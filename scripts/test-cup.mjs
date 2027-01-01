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
    "create table users(id uuid primary key default gen_random_uuid(),is_suspended boolean default false); create table showcase_entries(id uuid primary key default gen_random_uuid(),title text,creator_id uuid,live_url text,review_status text default 'APPROVED')",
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
    async function act(act, params = {}, index = 0, admin = true) {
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
        await play(db, rows[index].id, admin, f);
      } catch (e) {
        await q("rollback to step");
        throw e;
      }
      await q("release step");
    }
    await assert.rejects(act("open", {}, 0, false));
    await act("open");
    for (const [i, u] of rows.entries()) {
      const launch = (
        await q(
          "insert into showcase_entries(title,creator_id,live_url) values('App',$1,'https://example.org') returning id",
          [u.id],
        )
      ).rows[0].id;
      const entry = {
        launch,
        pitch: "Test aplikacji",
        accept: "yes",
        tools: "TS",
      };
      await assert.rejects(act("join", entry, (i + 1) % size, false));
      await act("join", entry, i, false);
      await act("in", { id: i + 1 });
    }
    await act("draw", { size });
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
