"use server";
import { createNotification } from "@/server/services/notifications";
import { pool } from "@/db";
import { revalidatePath } from "next/cache";
import { getVerifiedCurrentUser } from "@/lib/auth";
import { enforceUserRateLimit, isUuid } from "@/lib/security";
import { isBlockedEitherWay } from "@/server/data/moderation";
import { stages, type SaveKind } from "@/lib/studio";

async function actor() {
  const u = await getVerifiedCurrentUser();
  if (
    !u?.onboardingCompleted ||
    (await enforceUserRateLimit("studio", u.id, 90, 60))
  )
    throw Error("Unavailable");
  return u.id;
}
async function put(uid: string, kind: string, target: string, body = "") {
  await pool.query(
    `insert into studio_items(user_id,kind,target,body) values($1,$2,$3,$4)
 on conflict (user_id,kind,target) do update set body=excluded.body,updated_at=now()`,
    [uid, kind, target, body],
  );
}
async function validTarget(uid: string, person: boolean, id: string) {
  if (!isUuid(id)) return false;
  const { rows } = await pool.query(
    person
      ? `select id from users where id=$1 and not is_suspended`
      : `select owner_id as id from projects join users on users.id=projects.owner_id where projects.id=$1 and entry_type='PROJECT' and not is_suspended`,
    [id],
  );
  return !!rows[0] && !(await isBlockedEitherWay(uid, rows[0].id));
}
export async function saveStudio(kind: SaveKind, target: string, on: boolean) {
  const uid = await actor();
  if (
    !["person", "project", "like"].includes(kind) ||
    typeof on !== "boolean" ||
    typeof target !== "string" ||
    target.length > 100
  )
    throw Error("Invalid");
  if (on) {
    if (
        target === uid ||
          !(await validTarget(uid, kind !== "project", target))
    )
      throw Error("Unavailable");
    if (kind === "like") {
      const inserted = await pool.query(
        "insert into studio_items(user_id,kind,target) values($1,'like',$2) on conflict do nothing returning target",
        [uid, target],
      );
      if (
        inserted.rowCount &&
        (
          await pool.query(
            "select 1 from studio_items where user_id=$1 and target=$2 and kind='like'",
            [target, uid],
          )
        ).rowCount
      ) {
        await Promise.all(
          [uid, target].map((id) =>
            createNotification(
              id,
              "SYSTEM_ANNOUNCEMENT",
              "Nowe wzajemne dopasowanie",
              undefined,
              "/studio?tab=matches",
              { titleEn: "New mutual match" },
            ),
          ),
        );
      }
    } else await put(uid, kind, target);
  } else
    await pool.query(
      "delete from studio_items where user_id=$1 and kind=$2 and target=$3",
      [uid, kind, target],
    );
  revalidatePath("/studio");
}
export async function studioPost(form: FormData) {
  const uid = await actor();
  const kind = String(form.get("kind")),
    body = String(form.get("body") ?? "").trim(),
    target = String(form.get("target") ?? "self");
  if (
    !["crew", "weekend", "exchange", "feedback", "reply"].includes(kind) ||
    body.length > 650
  )
    throw Error("Invalid");
  if (kind === "reply") {
    if (
      uid === target ||
      !(await validTarget(uid, true, target)) ||
      !(
        await pool.query(
          "select 1 from studio_items where user_id=$1 and kind='feedback'",
          [target],
        )
      ).rowCount
    )
      throw Error("Unavailable");
  } else if (target !== "self") throw Error("Invalid");
  if (body) await put(uid, kind, target, body);
  else {
    await pool.query(
      "delete from studio_items where user_id=$1 and kind=$2 and target=$3",
      [uid, kind, target],
    );
    if (kind === "feedback")
      await pool.query(
        "delete from studio_items where kind='reply' and target=$1",
        [uid],
      );
  }
  revalidatePath("/studio");
}
export async function moveApplicant(form: FormData) {
  const uid = await actor(),
    id = String(form.get("id")),
    stage = String(form.get("stage")),
    note = String(form.get("note") ?? "").trim();
  if (!isUuid(id) || !stages.some((x) => x === stage) || note.length > 500)
    throw Error("Invalid");
  const result = await pool.query(
    `update applications a set pipeline_stage=$1,owner_note=$2 from projects p where p.id=a.project_id and p.owner_id=$3 and a.id=$4 and a.status='PENDING' returning p.id`,
    [stage, note, uid, id],
  );
  if (result.rows[0])
    revalidatePath("/projects/" + result.rows[0].id + "/applications");
}
export async function studioView(
  kind: "profileView" | "projectView",
  target: string,
) {
  const uid = await actor();
  if (
    !["profileView", "projectView"].includes(kind) ||
    target === uid ||
    !(await validTarget(uid, kind === "profileView", target))
  )
    return;
  if (
    kind === "projectView" &&
    (
      await pool.query("select 1 from projects where id=$1 and owner_id=$2", [
        target,
        uid,
      ])
    ).rowCount
  )
    return;
  await put(uid, kind, target);
}

export async function review(form: FormData) {
  const uid = await actor(),
    target = String(form.get("target")),
    project = String(form.get("project"));
  const scores = Array.from({ length: 6 }, (_, i) =>
    Number(form.get("score" + i)),
  );
  if (
    !isUuid(target) ||
    !isUuid(project) ||
    target === uid ||
    scores.some((s) => !Number.isInteger(s) || s < 1 || s > 5) ||
    (await isBlockedEitherWay(uid, target))
  )
    throw Error("Invalid");
  await pool.query(
    `insert into studio_reviews(project_id,author_id,subject_id,scores)
 select p.id,a.user_id,b.user_id,$4::integer[] from projects p join project_members a on a.project_id=p.id join project_members b on b.project_id=p.id
 where p.id=$1 and a.user_id=$2 and b.user_id=$3 and ((p.owner_id=a.user_id and b.collaboration_status='CONFIRMED') or (p.owner_id=b.user_id and a.collaboration_status='CONFIRMED')) on conflict do nothing`,
    [project, uid, target, scores],
  );
  revalidatePath("/builders/" + target);
}
