import { pool } from "@/db";
import type { EventRow, Game } from "./engine";
export type Team = {
  id: number;
  title: string;
  pitch: string;
  url: string;
  tools: string;
  video: string | null;
  seed: number | null;
  status: string;
  slug: string | null;
  cover: string | null;
  username: string | null;
  own: boolean;
};
export async function load(
  uid: string | null,
  admin: boolean,
  match: number,
  tab: string,
) {
  const manage = admin && tab === "admin";
  const e: EventRow = (await pool.query("select * from cup27.event")).rows[0];
  const [teams, games, options, comments, votes, picks, rank] =
    await Promise.all([
      pool.query<Team>(
        `select t.id,t.title,t.pitch,t.url,t.tools,t.video,t.seed,t.status,coalesce(s.slug,s.id::text) as slug,p.username,t.owner=$1 as own,
 (select id from showcase_images where entry_id=s.id order by sort_order limit 1) cover
 from cup27.entries t left join showcase_entries s on t.launch=s.id and s.review_status='APPROVED'
 left join profiles p on p.user_id=t.owner
 where $2 or t.owner=$1 or (t.status='in' and (s.id is not null or t.seed is not null)) order by t.seed,t.id`,
        [uid, manage],
      ),
      pool.query<Game>(
        `select g.id,g.a,g.b,g.round,g.winner,v.choice mine,
 coalesce(g.va,c.va) va,coalesce(g.vb,c.vb) vb from cup27.games g
 left join cup27.votes v on v.game=g.id and v.voter=$1
 left join lateral (select count(*) filter(where choice=g.a)::int va,count(*) filter(where choice=g.b)::int vb from cup27.votes where game=g.id and not invalid) c on g.a is not null and (v.voter is not null or $2) order by g.id`,
        [uid, admin],
      ),
      uid && e.phase === "open"
        ? pool.query<{ id: string; title: string }>(
            "select id,title from showcase_entries where creator_id=$1 and review_status='APPROVED' and live_url is not null",
            [uid],
          )
        : { rows: [] },
      match
        ? pool.query<{ id: number; username: string; body: string }>(
            "select c.id,p.username,c.body from cup27.comments c left join profiles p on p.user_id=c.author where game=$1 order by c.id desc limit 60",
            [match],
          )
        : { rows: [] },
      match && admin
        ? pool.query<{
            voter: string;
            choice: number;
            invalid: boolean;
            created: Date;
          }>(
            "select voter,choice,invalid,created from cup27.votes where game=$1 order by created desc",
            [match],
          )
        : { rows: [] },
      uid && tab === "picks"
        ? pool.query<{ game: number; choice: number }>(
            "select game,choice from cup27.picks where player=$1",
            [uid],
          )
        : { rows: [] },
      tab === "rank"
        ? pool.query<{ username: string; score: number }>(
            `select p.username,sum(case when g.winner=t.choice then 1<<(g.round-1) else 0 end)::int score from cup27.picks t join cup27.games g on t.game=g.id left join profiles p on p.user_id=t.player group by t.player,p.username order by score desc,p.username limit 100`,
          )
        : { rows: [] },
    ]);
  return {
    e,
    teams: teams.rows,
    games: games.rows,
    options: options.rows,
    comments: comments.rows,
    votes: votes.rows,
    picks: Object.fromEntries(picks.rows.map((x) => [x.game, x.choice])),
    rank: rank.rows,
  };
}
