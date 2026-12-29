import type { PoolClient } from "pg";
import { z } from "zod";
import { address } from "@/lib/test-url";

const create = z.object({
  project: z.union([z.literal(""), z.uuid()]),
  title: z.string().max(120),
  url: z.string().max(1000).transform(address),
  kind: z.enum(["web", "game", "mobile", "other"]),
  version: z.string().min(1).max(32).toLowerCase(),
  brief: z.string().min(10).max(2000),
  goal: z.coerce.number().int().min(1).max(50),
  questions: z
    .string()
    .transform((s) =>
      s
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.string().max(200)).max(5)),
});
const review = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  feedback: z.string().min(30).max(2500),
  bugs: z.string().max(1500),
  answers: z.array(z.string().trim().min(1).max(500)).max(5),
});
export class ExchangeError extends Error {}
function requireValue(value: unknown, code = "invalid"): asserts value {
  if (!value) throw new ExchangeError(code);
}
export async function exchange(
  db: PoolClient,
  me: string,
  f: FormData,
  image: string | null,
) {
  const get = (k: string) => String(f.get(k) ?? "").trim();
  const op = get("op");
  // Purge abandoned private attachments in small batches without requiring a cron job.
  await db.query(
    "UPDATE test_swaps SET draft=null WHERE id IN (SELECT id FROM test_swaps WHERE draft IS NOT NULL AND deadline<=now() ORDER BY deadline LIMIT 10 FOR UPDATE SKIP LOCKED)",
  );
  if (op === "new") {
    const d = create.parse(
      Object.fromEntries(Object.keys(create.shape).map((k) => [k, get(k)])),
    );
    requireValue(d.url);
    let title = d.title;
    if (d.project) {
      const result = await db.query(
        "SELECT name FROM projects WHERE id=$1 AND owner_id=$2",
        [d.project, me],
      );
      requireValue(result.rowCount);
      title = result.rows[0].name;
    }
    requireValue(title.length >= 2);
    const id = crypto.randomUUID();
    await db.query(
      `INSERT INTO test_rounds(id,owner,project,title,url,version,kind,brief,questions,goal,remaining)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10)`,
      [
        id,
        me,
        d.project || null,
        title,
        d.url.href,
        d.version,
        d.kind,
        get("focus")
          ? z
              .string()
              .max(2000)
              .parse(z.string().max(50).parse(get("focus")) + " · " + d.brief)
          : d.brief,
        d.questions,
        d.goal,
      ],
    );
    return "/testuj?tab=mine&id=" + id;
  }
  const id = z.uuid().parse(get("id")).toLowerCase();
  const swapOp = ["accept", "decline", "cancel", "submit", "message"].includes(
    op,
  );
  const pair = swapOp
    ? (
        await db.query("SELECT offered,requested FROM test_swaps WHERE id=$1", [
          id,
        ])
      ).rows[0]
    : null;
  if (swapOp) requireValue(pair, "expired");
  const requested = pair?.requested ?? id;
  const offered =
    pair?.offered ??
    (op === "offer" ? z.uuid().parse(get("offered")).toLowerCase() : null);
  // Lock both rounds in stable order before checking availability or changing a swap.
  const rounds = (
    await db.query(
      `SELECT t.* FROM test_rounds t JOIN users u ON u.id=t.owner
 WHERE t.id=ANY($1::uuid[]) AND NOT u.is_suspended AND NOT EXISTS(SELECT 1 FROM blocks WHERE
 (blocker_id=$2 AND blocked_id=t.owner) OR (blocked_id=$2 AND blocker_id=t.owner)) ORDER BY t.id FOR UPDATE OF t`,
      [[requested, offered], me],
    )
  ).rows;
  const a = rounds.find((r) => r.id === offered),
    b = rounds.find((r) => r.id === requested);
  requireValue(b, "closed");
  const mine = "/testuj?tab=mine&id=";
  const swaps = "/testuj?tab=swaps&id=";
  async function notify(
    to: string,
    pl: string,
    en: string,
    body: string,
    path: string,
  ) {
    await db.query(
      `INSERT INTO notifications(id,user_id,actor_id,type,title,body,link)
 SELECT $1,id,$2,'SYSTEM_ANNOUNCEMENT',CASE WHEN preferred_locale='en' THEN $3 ELSE $4 END,$5,$6 FROM users WHERE id=$7`,
      [crypto.randomUUID(), me, en, pl, body, path, to],
    );
  }
  function readReview(questions: string[]) {
    const d = review.parse({
      feedback: get("feedback"),
      bugs: get("bugs"),
      rating: get("rating"),
      answers: f.getAll("answer"),
    });
    requireValue(d.answers.length === questions.length);
    if (get("video")) {
      const url = address(z.string().max(1000).parse(get("video")));
      requireValue(url && url.protocol === "https:");
      d.feedback += "\n\n" + url.href;
    }
    return { ...d, image };
  }
  async function publish(
    round: string,
    tester: string,
    d: ReturnType<typeof readReview>,
  ) {
    await db.query(
      `INSERT INTO test_reviews(id,round_id,tester,rating,feedback,bugs,answers,screenshot)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        crypto.randomUUID(),
        round,
        tester,
        d.rating,
        d.feedback,
        d.bugs,
        d.answers,
        d.image,
      ],
    );
    await db.query("UPDATE test_rounds SET remaining=remaining-1 WHERE id=$1", [
      round,
    ]);
  }
  async function available(round: string, tester: string) {
    const {
      rows: [r],
    } = await db.query(
      `SELECT t.remaining > count(s.id) AND NOT t.closed
 AND NOT coalesce(bool_or(other.owner=$2),false)
 AND NOT EXISTS(SELECT 1 FROM test_reviews WHERE round_id=$1 AND tester=$2) ok
 FROM test_rounds t LEFT JOIN test_swaps s ON t.id IN(s.offered,s.requested) AND s.state='active' AND s.deadline>clock_timestamp()
 LEFT JOIN test_rounds other ON other.id=CASE WHEN s.offered=t.id THEN s.requested ELSE s.offered END
 WHERE t.id=$1 GROUP BY t.id`,
      [round, tester],
    );
    requireValue(r.ok, "busy");
  }
  if (op === "helpful") {
    requireValue(b.owner === me);
    requireValue(
      (
        await db.query(
          "UPDATE test_reviews SET helpful=NOT helpful WHERE id=$1 AND round_id=$2",
          [z.uuid().parse(get("review")), id],
        )
      ).rowCount,
    );
    return mine + id;
  }
  if (op === "close") {
    requireValue(b.owner === me);
    await db.query("UPDATE test_rounds SET closed=true WHERE id=$1", [id]);
    await db.query(
      "UPDATE test_swaps SET state='cancelled' WHERE state='pending' AND $1 IN(offered,requested)",
      [id],
    );
    return mine + id;
  }
  if (op === "review") {
    requireValue(b.owner !== me);
    await available(id, me);
    await publish(id, me, readReview(b.questions));
    await notify(
      b.owner,
      "Nowa opinia z testu",
      "New test review",
      b.title,
      mine + id,
    );
    return "/testuj?tab=history&id=" + id;
  }
  requireValue(a && a.owner !== b.owner && [a.owner, b.owner].includes(me));
  const sender = a.owner === me,
    other = sender ? b : a,
    own = sender ? a : b;
  const title = a.title + " ↔ " + b.title;
  if (op === "offer" || op === "accept") {
    await available(a.id, b.owner);
    await available(b.id, a.owner);
  }
  if (op === "offer") {
    requireValue(sender);
    requireValue(
      !(
        await db.query(
          "SELECT 1 FROM test_swaps WHERE state='pending' AND offered IN($1,$2) AND requested IN($1,$2)",
          [a.id, b.id],
        )
      ).rowCount,
      "busy",
    );
    const key = crypto.randomUUID();
    await db.query(
      "INSERT INTO test_swaps(id,offered,requested) VALUES($1,$2,$3)",
      [key, a.id, b.id],
    );
    await notify(
      b.owner,
      "Propozycja wymiany",
      "Exchange request",
      title,
      swaps + key,
    );
    return swaps + key;
  }
  requireValue(swapOp);
  const s = (
    await db.query(
      "SELECT *,deadline>clock_timestamp() live FROM test_swaps WHERE id=$1 FOR UPDATE",
      [id],
    )
  ).rows[0];
  requireValue(s, "expired");
  const path = swaps + id;
  if (op === "message") {
    requireValue(
      s.state === "done" || (s.state === "active" && s.live),
      "expired",
    );
    const body = z.string().min(1).max(1000).parse(get("body"));
    await db.query(
      "INSERT INTO swap_messages(id,swap_id,sender,body) VALUES($1,$2,$3,$4)",
      [crypto.randomUUID(), id, me, body],
    );
    await notify(
      other.owner,
      "Wiadomość w wymianie",
      "Exchange message",
      title,
      path,
    );
    return path;
  }
  if (op === "submit") {
    requireValue(
      s.state === "active" && s.live && s.submitted_by !== me,
      "expired",
    );
    const data = readReview(other.questions);
    if (!s.submitted_by) {
      await db.query(
        "UPDATE test_swaps SET submitted_by=$2,draft=$3 WHERE id=$1",
        [id, me, data],
      );
      await notify(
        other.owner,
        "Druga osoba wysłała opinię",
        "Your partner submitted a review",
        title,
        path,
      );
    } else {
      // No review or screenshot is readable through the regular APIs until both writes commit.
      await publish(own.id, other.owner, s.draft);
      await publish(other.id, me, data);
      await db.query(
        "UPDATE test_swaps SET state='done',draft=null WHERE id=$1",
        [id],
      );
      await notify(
        other.owner,
        "Obie opinie są już dostępne",
        "Both reviews are ready",
        title,
        path,
      );
    }
    return path;
  }
  requireValue(
    s.state === "pending" &&
      (sender ? op === "cancel" : ["accept", "decline"].includes(op)),
    "expired",
  );
  if (op === "accept") {
    await db.query(
      "UPDATE test_swaps SET state='active',deadline=clock_timestamp()+interval '48 hours' WHERE id=$1",
      [id],
    );
    await notify(
      other.owner,
      "Wymiana przyjęta. Macie 48 godzin",
      "Exchange accepted. You have 48 hours",
      title,
      path,
    );
  } else {
    await db.query("UPDATE test_swaps SET state=$2 WHERE id=$1", [
      id,
      sender ? "cancelled" : "declined",
    ]);
    await notify(
      other.owner,
      sender ? "Wycofano propozycję" : "Odrzucono propozycję",
      sender ? "Request withdrawn" : "Request declined",
      title,
      path,
    );
  }
  return path;
}
