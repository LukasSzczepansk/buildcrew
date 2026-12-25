"use server";
import { pool } from "@/db";
import { getVerifiedCurrentUser, isAdmin } from "@/lib/auth";
import { isUuid, enforceUserRateLimit } from "@/lib/security";
import { fields, enabled } from "@/lib/modules";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
async function who(scope: string, limit: number) {
  const user = await getVerifiedCurrentUser();
  if (!user || !user.onboardingCompleted) redirect("/login");
  if (await enforceUserRateLimit("modules:" + scope, user.id, limit, 3600))
    redirect("/" + scope.split(":")[0] + "?error=rate");
  return user;
}
function finish(base: string, id = "", error = ""): never {
  revalidatePath(base);
  const q = new URLSearchParams();
  if (isUuid(id)) q.set("id", id);
  if (error) q.set("error", error);
  redirect(base + (q.size ? "?" + q : ""));
}
export async function duelAction(f: FormData) {
  const base = "/battles",
    op = str(f, "op"),
    id = str(f, "id");
  if (!enabled.battles) redirect("/feed");
  const u = await who("battles:" + op.slice(0, 20), op === "new" ? 8 : 100),
    me = u.id;
  if (op !== "new" && !isUuid(id)) finish(base, "", "invalid");
  const bad = (code: string): never =>
    finish(base, op === "new" ? "" : id, code);
  let count = 0;
  if (op === "new") {
    const ids = [str(f, "a").toLowerCase(), str(f, "b").toLowerCase()].sort();
    if (!ids.every((x) => isUuid(x)) || ids[0] === ids[1]) bad("invalid");
    const result = await pool.query(
      `insert into bc_duels(creator,rival,title,kind,brief,hours,art_a,ends,launch_a,launch_b,started_by)
      select a.creator_id,b.creator_id,'Battles','launch','',24,'',now()+interval '24 hours',a.id,b.id,$3
      from bc15_launches a cross join bc15_launches b
      where a.id=$1 and b.id=$2 and a.creator_id<>b.creator_id
      and (a.project_id is null or a.project_id is distinct from b.project_id)
      and not exists(select 1 from blocks where blocker_id in (a.creator_id,b.creator_id,$3) and blocked_id in (a.creator_id,b.creator_id,$3))
      on conflict (launch_a,launch_b) do nothing returning id`,
      [...ids, me],
    );
    const match =
      result.rows[0] ??
      (
        await pool.query(
          "select id from bc15_battles where launch_a=$1 and launch_b=$2",
          ids,
        )
      ).rows[0];
    if (!match) bad("changed");
    finish(base, match.id);
  } else if (op === "vote") {
    const side = str(f, "side");
    if (!["0", "1"].includes(side)) bad("invalid");
    count =
      (
        await pool.query(
          `insert into bc_ballots(duel,voter,side) select d.id,$2,$3 from bc15_battles d join users a on a.id=d.creator join users b on b.id=d.rival where d.id=$1 and d.ends>now() and not a.is_suspended and not b.is_suspended and $2 not in (d.creator,d.rival) on conflict do nothing`,
          [id, me, Number(side)],
        )
      ).rowCount ?? 0;
  } else if (op === "comment") {
    const body = str(f, "body");
    if (!body || body.length > 500) bad("invalid");
    count =
      (
        await pool.query(
          "insert into bc_replies(duel,author,body) select id,$2,$3 from bc15_battles where id=$1 and ends is not null and (ends<=now() or exists(select 1 from bc_ballots where duel=$1 and voter=$2))",
          [id, me, body],
        )
      ).rowCount ?? 0;
  } else if (op === "remove") {
    count =
      (
        await pool.query(
          "delete from bc_duels where id=$1 and ((creator=$2 and rival is null) or $3)",
          [id, me, isAdmin(u.email, u.systemRole)],
        )
      ).rowCount ?? 0;
    if (count) finish(base);
  }
  finish(base, id, count ? "" : "changed");
}
export async function taskAction(f: FormData) {
  const base = "/bounties",
    op = str(f, "op"),
    id = str(f, "id");
  if (!enabled.bounties) redirect("/feed");
  const u = await who("bounties:" + op.slice(0, 20), op === "new" ? 10 : 90),
    me = u.id;
  if (op !== "new" && !isUuid(id)) finish(base, "", "invalid");
  const body = str(f, "body");
  let count = 0;
  if (op === "new") {
    const title = str(f, "title"),
      kind = str(f, "kind"),
      price = Number(str(f, "price")),
      mins = Number(str(f, "minutes"));
    if (
      !Object.hasOwn(fields, kind) ||
      title.length < 3 ||
      title.length > 90 ||
      body.length < 10 ||
      body.length > 2000 ||
      !Number.isInteger(price) ||
      price < 1 ||
      price > 100000 ||
      !Number.isInteger(mins) ||
      mins < 1 ||
      mins > 43200
    )
      finish(base, "", "invalid");
    const r = await pool.query(
      "insert into bc_tasks(owner_id,title,kind,price,minutes,body) values($1,$2,$3,$4,$5,$6) returning id",
      [me, title, kind, price, mins, body],
    );
    finish(base, r.rows[0].id);
  }
  const args = [id, me];
  if (op === "save" || op === "unsave") {
    await pool.query(
      op === "save"
        ? "insert into bc_pins(task,person) select id,$2 from bc_tasks where id=$1 on conflict do nothing"
        : "delete from bc_pins where task=$1 and person=$2",
      args,
    );
    revalidatePath(base);
    return;
  }
  if (op === "apply" && body.length >= 5 && body.length <= 900)
    count =
      (
        await pool.query(
          `insert into bc_offers(task,applicant,body) select t.id,$2,$3 from bc_tasks t join users u on t.owner_id=u.id where t.id=$1 and not u.is_suspended and t.owner_id<>$2 and t.stage='open' and not exists(select 1 from blocks where (blocker_id=$2 and blocked_id=t.owner_id) or (blocked_id=$2 and blocker_id=t.owner_id)) for update of t on conflict do nothing`,
          [...args, body],
        )
      ).rowCount ?? 0;
  if (op === "select" && isUuid(str(f, "worker")))
    count =
      (
        await pool.query(
          `update bc_tasks set worker=$3,stage='work' where id=$1 and owner_id=$2 and stage='open' and exists(select 1 from bc_offers o join users u on o.applicant=u.id where task=$1 and applicant=$3 and not u.is_suspended)`,
          [...args, str(f, "worker")],
        )
      ).rowCount ?? 0;
  if (op === "deliver" && body.length >= 5 && body.length <= 1500)
    count =
      (
        await pool.query(
          "update bc_tasks set delivery=$3,stage='review' where id=$1 and worker=$2 and stage='work'",
          [...args, body],
        )
      ).rowCount ?? 0;
  if (op === "accept" || op === "revise")
    count =
      (
        await pool.query(
          "update bc_tasks set stage=$3 where id=$1 and owner_id=$2 and stage='review'",
          [...args, op === "accept" ? "done" : "work"],
        )
      ).rowCount ?? 0;
  if (op === "cancel")
    count =
      (
        await pool.query(
          "update bc_tasks set stage='closed' where id=$1 and owner_id=$2 and stage='open'",
          args,
        )
      ).rowCount ?? 0;
  finish(base, id, count ? "" : "changed");
}
