import type { PoolClient } from "pg";
import { randomInt } from "node:crypto";
export type Game = {
  id: number;
  round: number;
  a: number | null;
  b: number | null;
  winner: number | null;
  va: number | null;
  vb: number | null;
  mine?: number;
};
export type EventRow = {
  phase: "draft" | "open" | "picks" | "live" | "done";
  size: number;
  round: number;
  deadline: Date | null;
  jury: number | null;
};
/** A picture that is already saved (id) or a new one (base64 WebP). */
export type Picture = { id: string; data?: never } | { id?: never; data: string };
const CATEGORIES = ["SAAS", "AI", "WEB", "MOBILE", "GAMES", "DEVTOOLS", "EDUCATION", "OTHER"];
export class Rule extends Error {}
function check(ok: unknown, code = "error"): asserts ok {
  if (!ok) throw new Rule(code);
}
function link(raw: string) {
  // People type "myapp.com", so a missing scheme means https.
  const value = raw.includes("://") ? raw : "https://" + raw;
  const u = URL.canParse(value) ? new URL(value) : null;
  check(
    u &&
      ["https:", "http:"].includes(u.protocol) &&
      !u.username &&
      !u.password &&
      u.hostname.includes(".") &&
      value.length <= 2048,
    "link",
  );
  return u.href;
}
export async function play(
  db: PoolClient,
  user: string,
  admin: boolean,
  f: FormData,
  images: Picture[] = [],
) {
  const val = (k: string) => String(f.get(k) ?? "").trim();
  const n = (k: string) => Number(val(k));
  const act = val("act"),
    id = n("id");
  const staff = !["vote", "join", "edit", "leave", "pick", "comment"].includes(act);
  if (staff) check(admin);
  const query = (sql: string, args: unknown[] = []) => db.query(sql, args);
  const one = async (sql: string, args: unknown[] = []) => {
    const r = await query(sql, args);
    check(r.rowCount === 1);
    return r.rows[0];
  };
  const e: EventRow = await one(
    "select * from cup27.event where id=1 for " + (staff ? "update" : "share"),
  );
  check(e.phase === val("phase") && e.round === n("round"), "closed");
  if (staff)
    await query(
      "insert into cup27.audit(actor,action,detail) values($1,$2,$3)",
      [
        user,
        act,
        JSON.stringify(
          Object.fromEntries(
            [...f.entries()].filter(([k]) => !k.startsWith("$")).slice(0, 100),
          ),
        ).slice(0, 6000),
      ],
    );
  if (act === "open") {
    check(e.phase === "draft");
    await one("update cup27.event set phase='open'");
  } else if (act === "join" || act === "edit") {
    const between = (k: string, min: number, max: number) =>
      val(k).length >= min && val(k).length <= max;
    check(e.phase === "open", "closed");
    check(
      between("pitch", 10, 160) &&
        between("about", 40, 2500) &&
        between("hint", 0, 500) &&
        between("tools", 1, 150) &&
        CATEGORIES.includes(val("category")) &&
        val("accept") === "yes",
    );
    // Either a published launch, or just a name and a link.
    const launch = val("launch") || null;
    const row = launch
      ? await one(
          "select title,live_url,exists(select from showcase_images where entry_id=s.id) cover from showcase_entries s where id=$1 and creator_id=$2 and review_status='APPROVED' for share",
          [launch, user],
        )
      : { title: val("title"), live_url: val("url"), cover: false };
    check(launch || between("title", 2, 60));
    check(images.length <= 5 && (images.length || row.cover), "image");
    const fields = [
      user,
      launch,
      row.title,
      val("pitch"),
      link(row.live_url),
      val("tools"),
      val("video") ? link(val("video")) : null,
      val("about"),
      val("hint"),
      val("category"),
    ];
    const entry = (
      await one(
        act === "join"
          ? "insert into cup27.entries(owner,launch,title,pitch,url,tools,video,about,hint,category) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id"
          : "update cup27.entries set launch=$2,title=$3,pitch=$4,url=$5,tools=$6,video=$7,about=$8,hint=$9,category=$10,status='pending' where owner=$1 and seed is null returning id",
        fields,
      )
    ).id;
    await query(
      "delete from cup27.images where entry=$1 and id<>all($2::uuid[])",
      [entry, images.flatMap((x) => x.id ?? [])],
    );
    for (const [sort, x] of images.entries()) {
      const saved = x.id
        ? await query(
            "update cup27.images set sort=$1 where id=$2 and entry=$3",
            [sort, x.id, entry],
          )
        : await query(
            "insert into cup27.images(sort,data,entry) values($1,$2,$3)",
            [sort, x.data, entry],
          );
      check(saved.rowCount === 1, "image");
    }
  } else if (act === "leave") {
    check(e.phase === "open" && val("confirm") === "yes");
    await one("delete from cup27.entries where owner=$1 and seed is null", [
      user,
    ]);
  } else if (act === "in" || act === "out") {
    check(e.phase === "open");
    await one("update cup27.entries set status=$1 where id=$2", [act, id]);
  } else if (act === "draw") {
    const size = n("size");
    check(
      e.phase === "open" &&
        [16, 32, 64].includes(size) &&
        val("confirm") === "yes",
    );
    const entrants = (
      await query(
        "select t.id,t.launch,u.id as account,s.review_status,s.live_url,u.is_suspended,t.url from cup27.entries t left join showcase_entries s on s.id=t.launch left join users u on u.id=t.owner where t.status='in'",
      )
    ).rows;
    check(
      entrants.length === size &&
        entrants.every(
          (x) =>
            x.account &&
            !x.is_suspended &&
            (!x.launch ||
              (x.review_status === "APPROVED" && link(x.live_url) === x.url)),
        ),
    );
    for (let i = size - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [entrants[i], entrants[j]] = [entrants[j], entrants[i]];
    }
    for (const [i, t] of entrants.entries())
      await one("update cup27.entries set seed=$1 where id=$2", [i + 1, t.id]);
    for (let i = 1; i < size; i++) {
      const offset = 2 * (i - 1);
      await one("insert into cup27.games(id,round,a,b) values($1,$2,$3,$4)", [
        i,
        Math.log2(size) - Math.floor(Math.log2(size - i)),
        entrants[offset]?.id ?? null,
        entrants[offset + 1]?.id ?? null,
      ]);
    }
    await one("update cup27.event set phase='picks',size=$1", [size]);
  } else if (act === "pick") {
    check(e.phase === "picks");
    const picks: number[] = [];
    for (const g of (await query("select * from cup27.games order by id"))
      .rows) {
      const choice = n("p" + g.id);
      check(
        choice > 0 &&
          [g.a ?? picks.shift(), g.b ?? picks.shift()].includes(choice),
      );
      picks.push(choice);
      await one(
        "insert into cup27.picks values($1,$2,$3) on conflict(player,game) do update set choice=excluded.choice",
        [user, g.id, choice],
      );
    }
  } else if (act === "vote") {
    check(e.phase === "live");
    await one(
      `insert into cup27.votes(game,voter,choice) select g.id,$1,$2::int from cup27.games g,cup27.event e where g.id=$3 and g.round=e.round and $2::int in(g.a,g.b) and clock_timestamp()<e.deadline`,
      [user, n("choice"), id],
    );
  } else if (act === "comment") {
    check(val("body").length >= 2 && val("body").length <= 400);
    await query("select pg_advisory_xact_lock(hashtext($1))", [user]);
    await one(
      "insert into cup27.comments(game,author,body) select $1,$2,$3 where not exists(select from cup27.comments where author=$2 and created>clock_timestamp()-interval '30 seconds')",
      [id, user, val("body")],
    );
  } else if (act === "remove") {
    await one("delete from cup27.comments where id=$1", [id]);
  } else if (act === "invalidate") {
    check(e.phase === "live");
    await one(
      "update cup27.votes v set invalid=not invalid from cup27.games g where v.game=g.id and g.round=$1 and v.game=$2 and v.voter=$3",
      [e.round, id, val("voter")],
    );
  } else if (act === "jury") {
    check(e.phase === "done");
    await one(
      "update cup27.event set jury=$1 where exists(select from cup27.entries where id=$1 and seed is not null)",
      [id],
    );
  } else if (act === "next") {
    check(["picks", "live"].includes(e.phase) && val("confirm") === "yes");
    if (e.phase === "live") {
      await one("select id from cup27.event where deadline<=clock_timestamp()");
      const winners: number[] = [];
      for (const g of (
        await query("select * from cup27.games where round=$1 order by id", [
          e.round,
        ])
      ).rows) {
        const { a, b } = await one(
          "select count(*) filter(where choice=$1)::int a,count(*) filter(where choice=$2)::int b from cup27.votes where game=$3 and not invalid",
          [g.a, g.b, g.id],
        );
        const winner = a === b ? n("tie" + g.id) : a > b ? g.a : g.b;
        check([g.a, g.b].includes(winner));
        await one("update cup27.games set winner=$2,va=$3,vb=$4 where id=$1", [
          g.id,
          winner,
          a,
          b,
        ]);
        winners.push(winner);
      }
      if (winners.length === 1) {
        await one("update cup27.event set phase='done',deadline=null");
        return;
      }
      for (const g of (
        await query("select id from cup27.games where round=$1 order by id", [
          e.round + 1,
        ])
      ).rows)
        await one("update cup27.games set a=$1,b=$2 where id=$3", [
          winners.shift(),
          winners.shift(),
          g.id,
        ]);
    }
    const hours = n("hours");
    check(Number.isInteger(hours) && hours >= 1 && hours <= 168);
    await one(
      "update cup27.event set phase='live',round=round+1,deadline=clock_timestamp()+make_interval(hours=>$1)",
      [hours],
    );
  } else throw new Rule();
}
