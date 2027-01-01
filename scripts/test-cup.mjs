import { play } from "../src/app/cup/engine.ts";
import pg from "pg";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const db = new pg.Client({ connectionString: process.env.CUP_TEST_URL });
assert(process.env.CUP_TEST_URL, "Use an empty local test database");
await db.connect();
const q = (sql, args) => db.query(sql, args);
try {
  await q("begin");
  await q(
    "create table users(id uuid primary key default gen_random_uuid(),is_suspended boolean default false); create table showcase_entries(id uuid primary key default gen_random_uuid(),title text,creator_id uuid,live_url text,review_status text default 'APPROVED'); create table showcase_images(entry_id uuid)",
  );
  const sql = readFileSync("database/cup2027.sql", "utf8").replace(
    /^BEGIN;|COMMIT;/gm,
    "",
  );
  for (const size of [16, 32, 64]) {
    await q("savepoint edition");
    await q(sql);
    await q(sql);
    const { rows } = await q(
      "insert into users select gen_random_uuid() from generate_series(1,$1) returning id",
      [size],
    );
    const pic = { data: "UklGRg==" };
    const about = "Dluzszy opis projektu, ktory ma ponad czterdziesci znakow.";
    async function act(act, params = {}, index = 0, admin = true, images = [pic]) {
      const f = new FormData();
      const { phase, round } = (await q("select * from cup27.event")).rows[0];
      for (const [k, v] of Object.entries({
        phase,
        round,
        act,
        confirm: "yes",
        hours: 1,
        ...params,
      }))
        f.set(k, v);
      await q("savepoint step");
      try {
        await play(db, rows[index].id, admin, f, images);
      } catch (e) {
        await q("rollback to step");
        throw e;
      }
      await q("release step");
    }
    await assert.rejects(act("open", {}, 0, false));
    await act("open");
    // Entry with just a name and a link, no launch. Used by user 0.
    const direct = {
      title: "Link App",
      url: "example.org/app",
      pitch: "Test aplikacji",
      about,
      category: "WEB",
      accept: "yes",
      tools: "TS",
    };
    for (const bad of [
      { url: "javascript:alert(1)" },
      { url: "ftp://example.org" },
      { url: "localhost" },
      { url: "" },
      { title: "A" },
      { title: "A".repeat(61) },
      { accept: "" },
      { about: "za krotko" },
      { category: "NOPE" },
      { pitch: "a".repeat(161) },
      { hint: "a".repeat(501) },
    ])
      await assert.rejects(act("join", { ...direct, ...bad }, 0, false));
    await act("join", direct, 0, false);
    await assert.rejects(act("join", direct, 0, false));
    await assert.rejects(act("leave", { confirm: "yes" }, 1, false));
    await assert.rejects(act("leave", { confirm: "" }, 0, false));
    await act("leave", {}, 0, false);
    await act("join", direct, 0, false);
    const first = (await q("select * from cup27.entries")).rows;
    assert.equal(first.length, 1);
    assert.equal(first[0].url, "https://example.org/app");
    assert.equal(first[0].launch, null);
    // Pictures: required, at most five, and nobody can attach someone else's.
    const pics = async () =>
      (await q("select id,sort from cup27.images order by sort")).rows;
    await assert.rejects(act("edit", direct, 0, false, []));
    await assert.rejects(act("edit", direct, 0, false, Array(6).fill(pic)));
    await assert.rejects(
      act("edit", direct, 0, false, [{ id: rows[1].id }]),
    );
    await assert.rejects(act("edit", direct, 1, false));
    await act("in", { id: first[0].id });
    const [old] = await pics();
    await act("edit", { ...direct, title: "Nowa" }, 0, false, [pic, { id: old.id }]);
    const after = await pics();
    assert.deepEqual([after.length, after[1].id], [2, old.id]);
    const edited = (await q("select * from cup27.entries")).rows[0];
    assert.deepEqual([edited.title, edited.status], ["Nowa", "pending"]);
    await act("in", { id: first[0].id });
    for (const [i, u] of rows.entries()) {
      if (!i) continue;
      const launch = (
        await q(
          "insert into showcase_entries(title,creator_id,live_url) values('App',$1,'https://example.org') returning id",
          [u.id],
        )
      ).rows[0].id;
      const entry = {
        launch,
        pitch: "Test aplikacji",
        about,
        category: "AI",
        accept: "yes",
        tools: "TS",
      };
      await assert.rejects(act("join", entry, (i + 1) % size, false));
      await act("join", entry, i, false);
      const own = await q("select id from cup27.entries where owner=$1", [u.id]);
      await act("in", { id: own.rows[0].id });
    }
    await act("draw", { size });
    await assert.rejects(act("leave", {}, 0, false));
    await assert.rejects(act("edit", direct, 0, false));
    const games = (await q("select * from cup27.games order by id")).rows;
    const queue = [],
      picks = {};
    for (const g of games) {
      const a = g.a ?? queue.shift();
      if (!g.b) queue.shift();
      queue.push(a);
      picks["p" + g.id] = a;
    }
    await assert.rejects(act("pick", { ...picks, p1: 0 }));
    await act("pick", picks, 0, false);
    await act("next");
    await assert.rejects(act("pick", picks));
    await assert.rejects(act("next"));
    for (let r = 1; r <= Math.log2(size); r++) {
      const ties = {};
      for (const g of (await q("select * from cup27.games where round=$1", [r]))
        .rows) {
        const vote = { id: g.id, choice: g.a };
        await assert.rejects(act("vote", { ...vote, choice: 9999 }));
        await act("vote", vote, 0, false);
        await assert.rejects(act("vote", vote, 0, false));
        if (!Object.keys(ties).length)
          await act("invalidate", { id: g.id, voter: rows[0].id });
        ties["tie" + g.id] = g.a;
      }
      await q("update cup27.event set deadline=now()-interval '1 minute'");
      await assert.rejects(act("next"));
      await act("next", ties);
    }
    assert.equal(
      (await q("select phase from cup27.event")).rows[0].phase,
      "done",
    );
    assert.equal(
      (await q("select winner from cup27.games order by id desc limit 1"))
        .rows[0].winner,
      games[0].a,
    );
    console.log(size, "OK");
    await q("rollback to edition");
  }
} finally {
  await q("rollback");
  await db.end();
}
