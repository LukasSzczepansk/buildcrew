import { pool } from "@/db";
import { getVerifiedCurrentUser, isAdmin } from "@/lib/auth";
import type { LAUNCH_CATEGORIES } from "@/lib/launches";
import type { EventRow, Game } from "./engine";
import type { Draft, LaunchOption } from "./join-form";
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
  const [teams, games, comments, votes, picks, rank] =
    await Promise.all([
      pool.query<Team>(
        `select t.id,t.title,t.pitch,t.url,t.tools,t.video,t.seed,t.status,coalesce(s.slug,s.id::text) as slug,p.username,t.owner=$1 as own,
 coalesce((select '/api/cup/images/'||id from cup27.images where entry=t.id order by sort limit 1),(select '/api/launches/images/'||id from showcase_images where entry_id=s.id order by sort_order limit 1)) cover
 from cup27.entries t left join showcase_entries s on t.launch=s.id and s.review_status='APPROVED'
 left join profiles p on p.user_id=t.owner
 where $2 or t.owner=$1 or (t.status='in' and (s.id is not null or t.seed is not null or (t.launch is null and t.owner is not null))) order by t.seed,t.id`,
        [uid, manage],
      ),
      pool.query<Game>(
        `select g.id,g.a,g.b,g.round,g.winner,v.choice mine,
 coalesce(g.va,c.va) va,coalesce(g.vb,c.vb) vb from cup27.games g
 left join cup27.votes v on v.game=g.id and v.voter=$1
 left join lateral (select count(*) filter(where choice=g.a)::int va,count(*) filter(where choice=g.b)::int vb from cup27.votes where game=g.id and not invalid) c on g.a is not null and (v.voter is not null or $2) order by g.id`,
        [uid, admin],
      ),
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
    comments: comments.rows,
    votes: votes.rows,
    picks: Object.fromEntries(picks.rows.map((x) => [x.game, x.choice])),
    rank: rank.rows,
  };
}

const launchImages =
  "(select array_agg('/api/launches/images/'||id order by sort_order) from showcase_images where entry_id=s.id)";

export type Entry = Omit<Draft, "images" | "launch" | "category"> & {
  category: (typeof LAUNCH_CATEGORIES)[number];
  id: number;
  status: string;
  username: string | null;
  own: boolean;
  editable: boolean;
  images: string[];
};
/** One project with everything voters need. Unapproved entries are visible only to the owner and admins. */
export async function getEntry(id: number, uid: string | null, admin: boolean) {
  const { rows } = await pool.query<Entry>(
    `select t.id,t.title,t.pitch,t.about,t.hint,t.category,t.url,t.tools,t.video,t.status,p.username,t.owner=$2 as own,
 (select phase='open' from cup27.event) editable,
 coalesce((select array_agg('/api/cup/images/'||id order by sort) from cup27.images where entry=t.id),${launchImages},'{}') images
 from cup27.entries t left join showcase_entries s on s.id=t.launch and s.review_status='APPROVED'
 left join profiles p on p.user_id=t.owner
 where t.id=$1 and ($3 or t.owner=$2 or (t.status='in' and (s.id is not null or t.seed is not null or (t.launch is null and t.owner is not null))))`,
    [id, uid, admin],
  );
  return rows[0];
}

export async function getJoinData(uid: string) {
  const [event, mine, options] = await Promise.all([
    pool.query<EventRow>("select * from cup27.event"),
    pool.query<Draft>(
      `select launch,title,url,pitch,about,hint,category,tools,video,
 coalesce((select json_agg(json_build_object('id',id,'src','/api/cup/images/'||id) order by sort) from cup27.images where entry=t.id),'[]') images
 from cup27.entries t where owner=$1`,
      [uid],
    ),
    pool.query<LaunchOption>(
      `select s.id,title,live_url url,left(tagline,160) pitch,left(description,2500) about,category::text,
 left(array_to_string(technologies,', '),150) tools,${launchImages}[1] cover
 from showcase_entries s where creator_id=$1 and review_status='APPROVED' and live_url is not null order by created_at desc`,
      [uid],
    ),
  ]);
  return { event: event.rows[0], mine: mine.rows[0] ?? null, options: options.rows };
}

export type AdminEntry = Omit<Entry, "status" | "own" | "editable"> & {
  status: "pending" | "in" | "out";
  owner: string | null;
  email: string | null;
  blocked: boolean;
};
/** Every entry with contact details, newest first, the ones waiting for a decision on top. Admins only. */
export async function listCupEntries() {
  const u = await getVerifiedCurrentUser();
  if (!u || u.isSuspended || !isAdmin(u.email, u.systemRole)) return { event: null, entries: [] };
  const [event, entries] = await Promise.all([
    pool.query<EventRow>("select * from cup27.event"),
    pool.query<AdminEntry>(
      `select t.id,t.title,t.pitch,t.about,t.hint,t.category,t.url,t.tools,t.video,t.status,t.owner,p.username,u.email,
 (u.id is null or u.is_suspended or (t.launch is not null and (s.review_status is distinct from 'APPROVED' or s.live_url is null))) blocked,
 coalesce((select array_agg('/api/cup/images/'||id order by sort) from cup27.images where entry=t.id),${launchImages},'{}') images
 from cup27.entries t left join users u on u.id=t.owner left join profiles p on p.user_id=t.owner left join showcase_entries s on s.id=t.launch
 order by t.status<>'pending',t.id desc`,
    ),
  ]);
  return { event: event.rows[0] ?? null, entries: entries.rows };
}

/** Badge in the admin menu. Returns 0 when the cup tables are not installed. */
export async function countPendingCupEntries() {
  try {
    const { rows } = await pool.query<{ n: number }>("select count(*)::int n from cup27.entries where status='pending'");
    return rows[0].n;
  } catch {
    return 0;
  }
}
