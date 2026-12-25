import { and, asc, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getCurrentUser } from "@/lib/auth";
import { getRequestLocale } from "@/lib/site-server";
import { db } from "@/db";
import { duels, showcaseEntries as s, users } from "@/db/schema";
import { vote } from "@/server/actions/crew";
import { imagePath } from "@/components/crew/cards";
import { Topbar } from "@/components/layout/topbar";
import { safeHttpUrl } from "@/lib/security";
export default async function Battles({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; skip?: string }>;
}) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  const { category, skip } = await searchParams,
    en = (await getRequestLocale()) === "en";
  const [items, history] = await Promise.all([
    db
      .select({
        id: s.id,
        title: s.title,
        slug: s.slug,
        tag: s.tagline,
        creator: s.creatorId,
        category: s.category,
        url: s.liveUrl,
        cover: sql<
          string | null
        >`coalesce((select id::text from showcase_images where entry_id=${s.id} order by sort_order limit 1),(select 'cover/'||project_id::text from crew_covers where project_id=${s.projectId}))`,
      })
      .from(s)
      .innerJoin(users, eq(users.id, s.creatorId))
      .where(and(eq(s.reviewStatus, "APPROVED"), eq(users.isSuspended, false)))
      .orderBy(asc(s.id)),
    db.select().from(duels).orderBy(asc(duels.at), asc(duels.id)),
  ]);
  const scores = new Map(
    items.map((item) => [item.id, { ...item, rating: 1000, played: 0, wins: 0, week: 0 }]),
  );
  const used = new Set<string>();
  const monday = new Date();
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  for (const h of history) {
    const w = scores.get(h.won ? h.a : h.b),
      l = scores.get(h.won ? h.b : h.a);
    if (!w || !l) continue;
    const gain = Math.max(1, Math.round(32 / (1 + 10 ** ((w.rating - l.rating) / 400))));
    w.rating += gain;
    l.rating -= gain;
    w.played++;
    l.played++;
    w.wins++;
    if (h.at >= monday) w.week++;
    if (h.voter === u.id) used.add(h.a + h.b);
  }
  const ranked = [...scores.values()]
    .filter((i) => !category || i.category === category)
    .sort((a, b) => b.rating - a.rating);
  const best = [...ranked].sort((a, b) => b.week - a.week)[0];
  const pool = ranked.filter((i) => i.creator !== u.id);
  const n = Math.max(0, Number.parseInt(skip || "0") || 0);
  const rotated = pool.slice(n % pool.length).concat(pool.slice(0, n % pool.length));
  const first = rotated.find((a) => rotated.some((b) => a !== b && !used.has([a.id, b.id].sort().join(""))));
  const second = rotated.find((b) => first && first !== b && !used.has([first.id, b.id].sort().join("")));
  const mine = history
    .filter((h) => h.voter === u.id && scores.has(h.a) && scores.has(h.b))
    .reverse()
    .slice(0, 30);
  return (
    <>
      <Topbar
        title="Battles"
        subtitle={
          en
            ? "Which launch would you try? One vote per pair."
            : "Którą premierę chcesz wypróbować? Jeden głos na parę."
        }
      />
      <nav className="crew-tabs mb-5">
        {["", ...new Set(items.map((i) => i.category))].map((k) => (
          <Link
            className={k === (category || "") ? "crew-btn" : "crew-alt"}
            href={"/battles?category=" + k}
            key={k}
          >
            {k || (en ? "All" : "Wszystkie")}
          </Link>
        ))}
      </nav>
      {first && second ? (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {[first, second].map((x) => (
              <article key={x.id} className="crew-panel crew-tile">
                <Link
                  className="crew-cover aspect-video"
                  style={{ "--h": parseInt(x.id.slice(0, 4), 16) % 360 } as React.CSSProperties}
                  href={"/launches/" + (x.slug || x.id)}
                >
                  {x.cover ? (
                    <Image
                      unoptimized
                      fill
                      className="object-contain"
                      src={imagePath(x.cover)}
                      alt={x.title}
                    />
                  ) : (
                    <b className="text-4xl text-black">{x.title.slice(0, 2)}</b>
                  )}
                </Link>
                <h3>{x.title}</h3>
                <p>{x.tag}</p>
                <div className="crew-tabs mt-auto">
                  <Link className="crew-alt" href={"/launches/" + (x.slug || x.id)}>
                    {en ? "Details" : "Szczegóły"}
                  </Link>
                  {safeHttpUrl(x.url) && (
                    <a target="_blank" rel="noopener noreferrer" href={safeHttpUrl(x.url)!}>
                      {en ? "Website" : "Strona"} ↗
                    </a>
                  )}
                  <form
                    className="ml-auto"
                    action={vote.bind(null, x.id, x === first ? second.id : first.id)}
                  >
                    <button className="crew-btn">{en ? "Vote" : "Głosuję"}</button>
                  </form>
                </div>
              </article>
            ))}
          </div>
          {pool.length > 2 && (
            <Link
              className="crew-alt my-4"
              href={"/battles?category=" + (category || "") + "&skip=" + (n + 1)}
            >
              {en ? "Skip" : "Pomiń"}
            </Link>
          )}
        </>
      ) : (
        <div className="crew-panel mb-4">
          {en ? "No more pairs available." : "Nie ma kolejnych par."}{" "}
          <Link href="/launches">{en ? "See launches" : "Zobacz premiery"} ↗</Link>
        </div>
      )}
      <div className="crew-panel grid gap-3">
        <h3>Ranking Elo</h3>
        {best?.week > 0 && (
          <b className="crew-fit">
            {en ? "This week" : "Projekt tygodnia"} · {best.title} · {best.week}
          </b>
        )}
        {ranked.map((x, i) => (
          <Link
            key={x.id}
            className="flex items-center gap-3 border-t pt-3"
            href={"/launches/" + (x.slug || x.id)}
          >
            <small>{i + 1}</small>
            <strong>{x.title}</strong>
            <small className="ml-auto">
              {en ? "Wins" : "Wygrane"} {x.wins}/{x.played}
            </small>
            <b>{x.rating}</b>
          </Link>
        ))}
        <details>
          <summary>{en ? "My votes" : "Moje głosy"}</summary>
          {mine.map((h) => (
            <p key={h.id}>
              {h.at.toLocaleDateString(en ? "en-GB" : "pl-PL")} ·{" "}
              <strong>{scores.get(h.won ? h.a : h.b)?.title}</strong> vs{" "}
              {scores.get(h.won ? h.b : h.a)?.title}
            </p>
          ))}
        </details>
      </div>
    </>
  );
}
