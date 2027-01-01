-- Mistrzostwa: dluzszy opis, kategoria, wskazowka i zdjecia w zgloszeniu.
-- Uruchom w edytorze SQL Neon PRZED wdrozeniem kodu. Mozna uruchomic wiele razy, niczego nie kasuje.
BEGIN;
ALTER TABLE cup27.entries ADD COLUMN IF NOT EXISTS about text not null default '';
ALTER TABLE cup27.entries ADD COLUMN IF NOT EXISTS hint text not null default '';
ALTER TABLE cup27.entries ADD COLUMN IF NOT EXISTS category text not null default 'OTHER';
CREATE TABLE IF NOT EXISTS cup27.images(
 id uuid primary key default gen_random_uuid(), entry int not null references cup27.entries on delete cascade,
 sort int not null default 0, data text not null
);
CREATE INDEX IF NOT EXISTS cup_images_entry ON cup27.images(entry,sort);
COMMIT;
