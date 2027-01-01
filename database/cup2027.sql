BEGIN;
CREATE SCHEMA IF NOT EXISTS cup27;
CREATE TABLE IF NOT EXISTS cup27.event (
 id int primary key check(id=1), phase text not null default 'draft' check(phase in ('draft','open','picks','live','done')),
 size int check(size in(16,32,64)), round int not null default 0, deadline timestamptz, jury int
);
INSERT INTO cup27.event(id) values(1) on conflict do nothing;
CREATE TABLE IF NOT EXISTS cup27.entries(
 id serial primary key, owner uuid unique references public.users on delete set null,
 launch uuid unique references public.showcase_entries on delete set null,
 title text not null, pitch text not null, url text not null, video text, tools text not null,
 status text not null default 'pending' check(status in ('pending','in','out')), seed int unique
);
CREATE TABLE IF NOT EXISTS cup27.games(
 id int primary key, round int not null, a int references cup27.entries, b int references cup27.entries,
 winner int references cup27.entries, check(winner is null or winner in (a,b)), check(a<>b), va int, vb int
);
CREATE TABLE IF NOT EXISTS cup27.votes(
 game int references cup27.games, voter uuid references public.users on delete cascade, choice int references cup27.entries not null,
 created timestamptz default clock_timestamp(), invalid boolean default false, primary key(game,voter)
);
CREATE TABLE IF NOT EXISTS cup27.picks(
 player uuid references public.users on delete cascade, game int references cup27.games, choice int references cup27.entries not null, primary key(player,game)
);
CREATE TABLE IF NOT EXISTS cup27.comments(
 id serial primary key, game int references cup27.games not null, author uuid references public.users on delete cascade not null,
 body text not null, created timestamptz default clock_timestamp()
);
CREATE INDEX IF NOT EXISTS cup_comments_game ON cup27.comments(game,id);
CREATE TABLE IF NOT EXISTS cup27.audit(id serial primary key, actor uuid, action text, detail text, created timestamptz default now());
ALTER TABLE cup27.entries ADD COLUMN IF NOT EXISTS about text not null default '';
ALTER TABLE cup27.entries ADD COLUMN IF NOT EXISTS hint text not null default '';
ALTER TABLE cup27.entries ADD COLUMN IF NOT EXISTS category text not null default 'OTHER';
CREATE TABLE IF NOT EXISTS cup27.images(
 id uuid primary key default gen_random_uuid(), entry int not null references cup27.entries on delete cascade,
 sort int not null default 0, data text not null
);
CREATE INDEX IF NOT EXISTS cup_images_entry ON cup27.images(entry,sort);
COMMIT;
