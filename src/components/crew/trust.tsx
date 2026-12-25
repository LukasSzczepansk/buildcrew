import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { authAccounts } from "@/db/schema";
export async function Trust({ id, en }: { id: string; en: boolean }) {
  const [github] = await db
    .select({ login: authAccounts.providerLogin })
    .from(authAccounts)
    .where(and(eq(authAccounts.userId, id), eq(authAccounts.provider, "github")));
  const result = await db.execute(sql`with replies as (
 select sender_id,created_at,lag(sender_id) over w previous,lag(created_at) over w before_at
 from messages where created_at>now()-interval '90 days' and conversation_id in (select id from conversations where user_low_id=${id} or user_high_id=${id})
 window w as (partition by conversation_id order by created_at,id))
 select round(avg(extract(epoch from created_at-before_at)/60))::int minutes from replies where sender_id=${id} and previous<>${id} having count(*)>=5`);
  const minutes = Number(result.rows[0]?.minutes);
  return (
    <div className="crew-tabs">
      {github && <span className="crew-fit">{en ? "Connected GitHub" : "Połączony GitHub"} ✓</span>}
      {Number.isFinite(minutes) && (
        <small>
          {en ? "Average reply time (90 days)" : "Średni czas odpowiedzi (90 dni)"} ·{" "}
          {minutes > 120 ? Math.round(minutes / 60) + " h" : minutes + " min"}
        </small>
      )}
    </div>
  );
}
