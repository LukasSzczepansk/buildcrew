import { db } from "@/db";
import { crewActions as c, profiles, blocks, users } from "@/db/schema";
import { and, desc, eq, or, notExists } from "drizzle-orm";
import { mark } from "@/server/actions/crew";
export { Recent, History } from "./history";
export async function Discussion({
  id,
  en,
  owner,
  active,
}: {
  id: string;
  en: boolean;
  owner: string;
  active: boolean;
}) {
  const rows = await db
    .select({ id: c.id, name: profiles.username, note: c.note, owner: c.owner })
    .from(c)
    .innerJoin(profiles, eq(profiles.userId, c.owner))
    .innerJoin(users, eq(users.id, c.owner))
    .where(
      and(
        eq(c.target, id),
        eq(c.kind, "comment"),
        eq(users.isSuspended, false),
        notExists(
          db
            .select()
            .from(blocks)
            .where(
              or(
                and(eq(blocks.blockerId, owner), eq(blocks.blockedId, c.owner)),
                and(eq(blocks.blockedId, owner), eq(blocks.blockerId, c.owner)),
              ),
            ),
        ),
      ),
    )
    .orderBy(desc(c.at))
    .limit(50);
  return (
    <section id="discussion" className="crew-panel grid gap-3">
      <h3>{en ? "Discussion" : "Dyskusja"}</h3>
      {rows.map((r) => (
        <p key={r.id}>
          <strong>{r.name}</strong> · {r.note}
        </p>
      ))}
      {active && (
        <form action={mark.bind(null, "comment", id, "post")}>
          <textarea
            required
            maxLength={500}
            defaultValue={rows.find((x) => x.owner === owner)?.note}
            placeholder={en ? "Your public comment" : "Twój publiczny komentarz"}
            name="note"
          />
          <button className="crew-alt">
            {en ? "Publish or update comment" : "Opublikuj lub zmień komentarz"}
          </button>
        </form>
      )}
      {rows.some((r) => r.owner === owner) && (
        <form action={mark.bind(null, "comment", id, "clear")}>
          <button>{en ? "Delete" : "Usuń"}</button>
        </form>
      )}
    </section>
  );
}
