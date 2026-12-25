"use server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  friendRequests,
  friendships,
  conversations,
  applications,
  projects,
  profiles,
  crewActions as c,
  duels,
  showcaseEntries as s,
  users,
  projectRoles,
} from "@/db/schema";
import { getVerifiedCurrentUser } from "@/lib/auth";
import { prefsSchema, termSchema } from "@/lib/terms";
import { isBlockedEitherWay } from "@/server/data/moderation";
import { createNotification } from "@/server/services/notifications";
import { enforceUserRateLimit } from "@/lib/security";
async function actor() {
  const user = await getVerifiedCurrentUser();
  if (!user || (await enforceUserRateLimit("crew:v2", user.id, 120, 600)))
    throw Error("Verify account or retry later");
  return user.id;
}
function refresh() {
  revalidatePath("/", "layout");
}
export async function editPrefs(f: FormData) {
  const owner = await actor();
  const preferences = prefsSchema.parse({
    modes: f.getAll("modes"),
    ad: f.get("ad"),
    rate: Number(f.get("rate")),
  });
  await db.update(profiles).set({ preferences }).where(eq(profiles.userId, owner));
  refresh();
}
export async function editTerms(target: string, f: FormData) {
  const owner = await actor();
  const terms = termSchema.parse({
    mode: f.get("mode"),
    hours: f.get("hours"),
    min: Number(f.get("min")),
    max: Number(f.get("max")),
  });
  await db
    .update(projectRoles)
    .set({ terms })
    .where(
      and(
        eq(projectRoles.id, z.uuid().parse(target)),
        inArray(
          projectRoles.projectId,
          db.select({ id: projects.id }).from(projects).where(eq(projects.ownerId, owner)),
        ),
      ),
    );
  refresh();
}
export async function mark(kind: string, target: string, value: string, f: FormData) {
  const owner = await actor();
  target = z.uuid().parse(target).toLowerCase();
  z.enum(["person", "project", "board", "comment"]).parse(kind);
  let note = "";
  if (kind === "board") {
    z.enum(["new", "talk", "trial"]).parse(value);
    const [row] = await db
      .select({ id: applications.id })
      .from(applications)
      .innerJoin(projects, eq(projects.id, applications.projectId))
      .where(and(eq(applications.id, target), eq(projects.ownerId, owner)));
    if (!row) return;
    note = z.string().max(800).parse(f.get("note"));
  } else if (kind === "comment" && value !== "clear") {
    const [p] = await db
      .select()
      .from(projects)
      .where(
        and(
          eq(projects.id, target),
          eq(projects.entryType, "PROJECT"),
          eq(projects.lifecycleStatus, "ACTIVE"),
        ),
      );
    if (!p || (await isBlockedEitherWay(owner, p.ownerId))) return;
    note = z.string().trim().min(1).max(500).parse(f.get("note"));
    value = "post";
  } else {
    z.enum(["like", "skip", "save", "clear"]).parse(value);
    if (kind === "person" && (owner === target || (await isBlockedEitherWay(owner, target)))) return;
  }
  if(kind==="person"&&value==="like")kind="interest"
  const where = and(eq(c.owner, owner), eq(c.kind, kind), eq(c.target, target));
  if (value === "clear") {
    await db.delete(c).where(where);
    refresh();
    return;
  }
  const match = await db.transaction(async (tx) => {
    if (kind === "interest")
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${[owner, target].sort().join(":")}))`);
    const [old] = await tx.select().from(c).where(where);
    await tx
      .insert(c)
      .values({ owner, target, kind, value, note })
      .onConflictDoUpdate({ target: [c.owner, c.kind, c.target], set: { value, note, at: new Date() } });
    if (kind !== "interest" || value !== "like" || old?.value === "like") return false;
    const [other] = await tx
      .select()
      .from(c)
      .where(and(eq(c.owner, target), eq(c.kind, "interest"), eq(c.target, owner), eq(c.value, "like")));
    if (!other) return false;
    const [userLowId, userHighId] = [owner, target].sort();
    const added = await tx
      .insert(friendships)
      .values({ userLowId, userHighId })
      .onConflictDoNothing()
      .returning();
    await tx.insert(conversations).values({ userLowId, userHighId }).onConflictDoNothing();
    await tx
      .update(friendRequests)
      .set({ status: "ACCEPTED", updatedAt: new Date() })
      .where(
        and(eq(friendRequests.pairKey, userLowId + ":" + userHighId), eq(friendRequests.status, "PENDING")),
      );
    return !!added.length;
  });
  if (match)
    for (const id of [owner, target])
      await createNotification(
        id,
        "SYSTEM_ANNOUNCEMENT",
        "Wzajemne zainteresowanie",
        "Możecie zacząć rozmowę.",
        "/matches?tab=mutual",
        { titleEn: "New match", bodyEn: "Start a conversation." },
      );
  refresh();
}
export async function vote(winner: string, loser: string) {
  const voter = await actor();
  const [a, b] = [winner, loser].map((id) => z.uuid().parse(id).toLowerCase()).sort();
  const rows = await db
    .select({ id: s.id, creator: s.creatorId })
    .from(s)
    .innerJoin(users, eq(users.id, s.creatorId))
    .where(and(inArray(s.id, [a, b]), eq(s.reviewStatus, "APPROVED"), eq(users.isSuspended, false)));
  if (rows.length !== 2 || rows.some((r) => r.creator === voter)) return;
  await db
    .insert(duels)
    .values({ a, b, voter, won: winner.toLowerCase() === a })
    .onConflictDoNothing();
  refresh();
}
