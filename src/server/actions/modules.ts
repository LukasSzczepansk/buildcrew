"use server";
import { pool } from "@/db";
import { getVerifiedCurrentUser } from "@/lib/auth";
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
