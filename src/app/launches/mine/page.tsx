import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { pool } from "@/db";
import { getRequestLocale } from "@/lib/site-server";
import { LaunchOwnerActions } from "@/components/launches/launch-owner-actions";
export const metadata = { robots: { index: false, follow: false } };
export default async function Mine() {
  const u = await getCurrentUser();
  if (!u) redirect("/login?next=/launches/mine");
  const en = (await getRequestLocale()) === "en",
    t = (a: string, b: string) => (en ? b : a);
  const { rows } = await pool.query(
    `select e.id,e.title,e.tagline,e.review_status,e.review_note,e.published_at,e.revision_of,coalesce(e.slug,e.id::text) as slug,
 (select json_agg(json_build_object('day',to_char(d,'DD.MM'),'votes',v,'comments',c) order by d)
 from (select (now() at time zone 'Europe/Warsaw')::date-i as d from generate_series(0,6) i) days
 cross join lateral (select count(*) as v from showcase_reactions r where r.entry_id=e.id and r.reaction='APPLAUSE' and r.user_id<>e.creator_id and (r.created_at at time zone 'Europe/Warsaw')::date=d) votesday
 cross join lateral (select count(*) as c from showcase_comments x where x.entry_id=e.id and (x.created_at at time zone 'Europe/Warsaw')::date=d) commentsday
 ) as activity,
 (select count(*) from showcase_reactions r where r.entry_id=e.id and r.reaction='APPLAUSE' and r.user_id<>e.creator_id) votes,
 (select count(*) from showcase_comments c where c.entry_id=e.id) comments,
 (select count(*) from launch_signals s where s.entry_id=e.id and s.kind='save') saves,
 (select count(*) from launch_signals s where s.entry_id=e.id and s.kind='follow') followers,
 (select count(*) from launch_signals s where s.entry_id=e.id and s.kind='view') views,
 (select count(*) from launch_signals s where s.entry_id=e.id and s.kind='click') clicks
 from showcase_entries e where e.creator_id=$1 order by e.updated_at desc`,
    [u.id],
  );
  const names = en
    ? ["Visitors", "Votes", "Comments", "Clicks", "Saves", "Followers"]
    : [
        "Odwiedzający",
        "Głosy",
        "Komentarze",
        "Kliknięcia",
        "Zapisania",
        "Obserwujący",
      ];
  return (
    <div className="lr space-y-4">
      <header className="lr-hero">
        <Link href="/launches">← {t("Premiery", "Launches")}</Link>
        <h1>{t("Moje premiery", "My launches")}</h1>
        <Link className="lr-go" href="/launches/new">
          + {t("Dodaj premierę", "New launch")}
        </Link>
      </header>
      <p className="lr-meta">
        {t(
          "Odwiedziny i kliknięcia obejmują unikalne zalogowane konta ze zgodą na analitykę od instalacji 1.1. Pomijamy autora.",
          "Visitors and clicks count distinct signed-in accounts with analytics consent since 1.1, excluding the creator.",
        )}
      </p>
      {!rows.length && (
        <p className="lr-panel">
          {t(
            "Dodaj produkt, aby zobaczyć jego statystyki.",
            "Submit your product to see its stats.",
          )}
        </p>
      )}
      {rows.map((r) => (
        <article key={r.id} className="lr-panel space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl">
              <Link href={"/launches/" + r.slug}>{r.title} ↗</Link>
            </h2>
            <span className="lr-chip">
              {r.revision_of && t("Zmiana · ", "Revision · ")}
              {r.review_status === "APPROVED"
                ? r.published_at > new Date()
                  ? t("Zapowiedź", "Upcoming") +
                    " · " +
                    r.published_at.toLocaleDateString(en ? "en-GB" : "pl-PL", {
                      timeZone: "Europe/Warsaw",
                    })
                  : t("Opublikowano", "Published")
                : r.review_status === "PENDING"
                  ? t("W moderacji", "In review")
                  : t("Do poprawy", "Needs changes")}
            </span>
          </div>
          <p>{r.tagline}</p>
          {r.review_status === "REJECTED" && r.review_note && (
            <p className="rounded-xl border p-3">{r.review_note}</p>
          )}
          {r.review_status === "APPROVED" && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
              {[
                r.views,
                r.votes,
                r.comments,
                r.clicks,
                r.saves,
                r.followers,
              ].map((n, i) => (
                <div
                  className="rounded-xl bg-[var(--bc-surface-subtle)] p-3"
                  key={names[i]}
                >
                  <span className="lr-meta">{names[i]}</span>
                  <strong className="mt-1 block text-2xl">{n}</strong>
                </div>
              ))}
            </div>
          )}
          {r.review_status === "APPROVED" && (
            <Activity days={r.activity} en={en} />
          )}
          {rows.some((x) => x.revision_of === r.id) ? (
            <p>
              {t(
                "Edytuj osobną wersję zmian powyżej. Publiczna wersja jest nadal widoczna.",
                "Edit the separate revision. The public version remains available.",
              )}
            </p>
          ) : (
            <LaunchOwnerActions entryId={r.id} slug={r.slug} en={en} />
          )}
        </article>
      ))}
    </div>
  );
}

function Activity({
  days,
  en,
}: {
  days: { day: string; votes: number; comments: number }[];
  en: boolean;
}) {
  const max = Math.max(1, ...days.map((d) => Math.max(d.votes, d.comments)));
  return (
    <figure className="rounded-xl border p-3">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <strong>{en ? "Last 7 days" : "Ostatnie 7 dni"}</strong>
        <span className="flex gap-3">
          <span>
            <span className="text-emerald-500">●</span> {en ? "Votes" : "Głosy"}
          </span>
          <span>
            <span className="text-indigo-400">●</span>{" "}
            {en ? "Comments" : "Komentarze"}
          </span>
        </span>
      </figcaption>
      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[12px] tabular-nums">
        {days.map((d) => (
          <div key={d.day}>
            <div className="flex h-24 items-end justify-center gap-1 border-b">
              {[d.votes, d.comments].map((n, i) => (
                <div key={i} className="flex h-full flex-col justify-end">
                  <span>{n}</span>
                  <div
                    className={
                      (i ? "bg-indigo-400" : "bg-emerald-500") +
                      " mx-auto w-2 rounded-t sm:w-4"
                    }
                    style={{ height: (n / max) * 75 + "%" }}
                  />
                </div>
              ))}
            </div>
            <span className="mt-2 block">{d.day}</span>
          </div>
        ))}
      </div>
    </figure>
  );
}
