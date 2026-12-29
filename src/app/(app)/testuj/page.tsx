import Image from "next/image";
import { CoverField } from "./forms";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import {
  Globe,
  Gamepad2,
  Smartphone,
  Boxes,
  Plus,
  ArrowUpRight,
} from "lucide-react";
import { pool } from "@/db";
import { getVerifiedCurrentUser } from "@/lib/auth";
import { getRequestLocale } from "@/lib/site-server";
import { isUuid } from "@/lib/security";
import { Topbar } from "@/components/layout/topbar";
import { Feedback } from "./feedback";
import { Swaps, Offer } from "./swaps";
import { NewRound, TestForm } from "./forms";
import "./testing.css";

type Round = {
  id: string;
  owner: string;
  username: string;
  project: string | null;
  title: string;
  url: string;
  version: string;
  brief: string;
  questions: string[];
  kind: string;
  goal: number;
  remaining: number;
  closed: boolean;
  reviewed: boolean;
  revision: string | null;
};
type Review = {
  tester: string | null;
  id: string;
  username: string | null;
  rating: number;
  feedback: string;
  bugs: string;
  answers: string[];
  attached: boolean;
  helpful: boolean;
  created: Date;
};
export default async function Testing({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; id?: string; page?: string }>;
}) {
  const [user, locale, q] = await Promise.all([
    getVerifiedCurrentUser(),
    getRequestLocale(),
    searchParams,
  ]);
  if (!user) redirect("/login");
  const me = user.id,
    en = locale === "en",
    t = (pl: string, eng: string) => (en ? eng : pl);
  const id = isUuid(q.id) ? q.id : null;
  const tab = ["mine", "history", "new", "swaps"].includes(q.tab ?? "")
    ? q.tab
    : "discover";
  const page = Math.min(100000, Math.max(1, Math.trunc(Number(q.page) || 1)));
  const tabs = [
    ["discover", t("Odkrywaj", "Discover")],
    ["swaps", t("Moje wymiany", "My exchanges")],
    ["mine", t("Moje projekty", "My projects")],
    ["history", t("Moje testy", "My tests")],
  ];
  const kinds: Record<string, [string, typeof Globe]> = {
    web: [t("Strona", "Website"), Globe],
    game: [t("Gra", "Game"), Gamepad2],
    mobile: [t("Aplikacja", "Mobile app"), Smartphone],
    other: [t("Inne", "Other"), Boxes],
  };
  const filter =
    tab === "mine" || tab === "new"
      ? "t.owner=$1"
      : tab === "history"
        ? "v.id is not null"
        : "v.id is null AND remaining>(SELECT count(*) FROM test_swaps s WHERE t.id IN(s.offered,s.requested) AND s.state='active' AND s.deadline>now()) AND NOT closed AND NOT EXISTS(SELECT 1 FROM test_swaps s JOIN test_rounds other ON other.id=CASE WHEN t.id=s.offered THEN s.requested ELSE s.offered END WHERE t.id IN(s.offered,s.requested) AND other.owner=$1 AND s.state='active' AND s.deadline>now())";
  const rows =
    tab === "swaps" || (tab === "new" && !id)
      ? []
      : (
          await pool.query<Round>(
            `SELECT t.*,c.revision,p.username,v.id is not null reviewed
 FROM test_rounds t LEFT JOIN test_covers c ON c.round_id=t.id JOIN users u ON u.id=t.owner JOIN profiles p ON p.user_id=t.owner
 LEFT JOIN test_reviews v ON v.round_id=t.id AND v.tester=$1
 WHERE NOT u.is_suspended AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker_id=$1 AND blocked_id=t.owner) OR (blocked_id=$1 AND blocker_id=t.owner))
 AND ($2::uuid IS NULL OR t.id=$2) AND ${filter}
 ORDER BY ${tab === "history" ? "v" : "t"}.created DESC,t.id LIMIT 13 OFFSET $3`,
            [me, id, id ? 0 : (page - 1) * 12],
          )
        ).rows;
  const r = id ? rows[0] : undefined;
  if (tab !== "swaps" && id && !r) notFound();
  const projects =
    tab === "new"
      ? (
          await pool.query(
            "SELECT id,name,demo_url FROM projects WHERE owner_id=$1 ORDER BY name",
            [me],
          )
        ).rows
      : [];
  const reviews =
    r && tab !== "new" && (r.owner === me || r.reviewed)
      ? (
          await pool.query<Review>(
            `SELECT v.id,v.tester,p.username,v.rating,v.feedback,v.bugs,v.answers,v.helpful,v.created,v.screenshot IS NOT NULL attached
 FROM test_reviews v JOIN test_rounds t ON t.id=v.round_id LEFT JOIN profiles p ON p.user_id=v.tester
 WHERE v.round_id=$1 AND (t.owner=$2 OR v.tester=$2) ORDER BY v.created DESC`,
            [r.id, me],
          )
        ).rows
      : [];
  const picture = (a: Round) =>
    a.revision ? (
      <Image
        unoptimized
        className="tx-cover"
        width={1200}
        height={630}
        src={"/api/test-cover?id=" + a.id + "&v=" + a.revision}
        alt={t("Okładka projektu ", "Cover for ") + a.title}
      />
    ) : null;
  const progress = (a: Round) =>
    a.goal - a.remaining + "/" + a.goal + " " + t("opinii", "reviews");
  return (
    <div className="tx mx-auto max-w-5xl">
      <Topbar
        title={t("Wymiany", "Exchanges")}
        subtitle={t(
          "Przetestujcie nawzajem swoje projekty. Od akceptacji macie 48 godzin. Opinie zobaczycie po wysłaniu obu.",
          "Test each other’s projects within 48 hours of acceptance. Reviews unlock when both are submitted.",
        )}
      />
      <div className="flex flex-wrap justify-between gap-4 items-center mb-5">
        <nav className="flex gap-4 text-sm">
          {tabs.map(([key, label]) => (
            <Link
              className="py-2"
              aria-current={tab === key ? "page" : undefined}
              key={key}
              href={"/testuj?tab=" + key}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex gap-4 items-center">
          <Link className="tx-primary" href="/testuj?tab=new">
            <Plus size={16} />
            {t("Dodaj test", "New test")}
          </Link>
        </div>
      </div>
      {tab === "swaps" ? (
        <Swaps me={me} en={en} id={id ?? null} page={page} />
      ) : tab === "new" ? (
        <section className="tx-panel max-w-2xl">
          <h2>{t("Zleć test projektu", "Request a test")}</h2>
          <NewRound en={en} projects={projects} seed={r} />
        </section>
      ) : r ? (
        <div className="max-w-3xl grid gap-4">
          <Link href={"/testuj?tab=" + tab}>
            ← {t("Wróć do listy", "Back to list")}
          </Link>
          <article className="tx-panel">
            <small>
              {r.username} · {kinds[r.kind][0]} · {r.version} · {progress(r)}{" "}
              {r.closed && t("· Zamknięty", "· Closed")}
            </small>
            {picture(r)}
            <h2>{r.title}</h2>
            <p className="whitespace-pre-wrap">{r.brief}</p>
            <a
              href={r.url}
              target="_blank"
              rel="noopener noreferrer nofollow ugc"
              className="tx-secondary"
            >
              {new URL(r.url).hostname}
              <ArrowUpRight size={16} />
            </a>
            {r.owner === me && (
              <>
                <details key={r.revision ?? "none"} className="tx-edit">
                  <summary>
                    {r.revision
                      ? t("Zmień okładkę", "Edit cover")
                      : t("Dodaj okładkę", "Add cover")}
                  </summary>
                  <div className="grid gap-4 mt-4">
                    <TestForm
                      en={en}
                      op="cover"
                      id={r.id}
                      label={t("Zapisz zdjęcie", "Save image")}
                    >
                      <CoverField en={en} />
                    </TestForm>
                    <div className="flex flex-wrap gap-3">
                      <TestForm
                        en={en}
                        op="fetchCover"
                        id={r.id}
                        label={t("Pobierz ze strony", "Fetch from site")}
                      />
                      {r.revision && (
                        <TestForm
                          en={en}
                          op="clearCover"
                          id={r.id}
                          label={t("Usuń okładkę", "Remove cover")}
                        />
                      )}
                    </div>
                  </div>
                </details>
                {r.questions.map((x, i) => (
                  <p key={i}>
                    {i + 1}. {x}
                  </p>
                ))}
                <div className="flex flex-wrap gap-3">
                  <Link
                    className="tx-primary"
                    href={"/testuj?tab=new&id=" + r.id}
                  >
                    {t("Test nowej wersji", "Test new version")}
                  </Link>
                  {!r.closed && r.remaining > 0 && (
                    <TestForm
                      en={en}
                      op="close"
                      id={r.id}
                      label={t("Zamknij nabór", "Close listing")}
                    />
                  )}
                </div>
              </>
            )}
          </article>
          {r.owner !== me && !r.reviewed ? (
            <section className="tx-panel">
              <Offer me={me} en={en} target={r.id} owner={r.owner} />
              <details>
                <summary className="cursor-pointer font-semibold">
                  {t(
                    "Pomóż bez wymiany · napisz opinię",
                    "Help without an exchange · write a review",
                  )}
                </summary>
                <Feedback en={en} id={r.id} questions={r.questions} />
              </details>
            </section>
          ) : !reviews.length ? (
            <p>
              {t(
                "Tutaj zobaczysz pierwszą opinię.",
                "Your first review will appear here.",
              )}
            </p>
          ) : (
            reviews.map((v) => (
              <article
                id={"tester-" + v.tester}
                className="tx-panel"
                key={v.id}
              >
                <div className="flex justify-between gap-3">
                  <b>
                    {v.username ?? t("Usunięte konto", "Deleted account")} ·{" "}
                    {v.rating}/5
                  </b>
                  <small>
                    {v.created.toLocaleDateString(en ? "en-GB" : "pl-PL")}
                  </small>
                </div>
                <p className="whitespace-pre-wrap">{v.feedback}</p>
                {v.answers.map((x, i) => (
                  <p key={i}>
                    <strong>{r.questions[i]}</strong>
                    <br />
                    {x}
                  </p>
                ))}
                {v.bugs && (
                  <p>
                    <b>{t("Błędy", "Bugs")}</b>
                    <br />
                    {v.bugs}
                  </p>
                )}
                {v.attached && (
                  <a
                    target="_blank"
                    rel="noopener"
                    className="underline"
                    href={"/api/test-image?id=" + v.id}
                  >
                    {t("Zobacz zrzut ekranu", "View screenshot")}
                  </a>
                )}
                {r.owner === me ? (
                  <TestForm
                    en={en}
                    op="helpful"
                    id={r.id}
                    label={
                      v.helpful
                        ? t("✓ Przydatna · cofnij", "✓ Helpful · undo")
                        : t("Oznacz jako przydatną", "Mark helpful")
                    }
                  >
                    <input type="hidden" name="review" value={v.id} />
                  </TestForm>
                ) : (
                  v.helpful && t("✓ Przydatna opinia", "✓ Helpful review")
                )}
              </article>
            ))
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {rows.slice(0, 12).map((a) => {
              const [kind, Icon] = kinds[a.kind];
              return (
                <Link
                  key={a.id}
                  href={
                    "/testuj?tab=" +
                    (a.owner === me ? "mine" : tab) +
                    "&id=" +
                    a.id
                  }
                  className="tx-panel tx-card"
                >
                  {picture(a)}
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex gap-2 items-center">
                      <Icon size={18} />
                      {kind} · {a.version}
                    </span>
                    <b>
                      {tab === "discover" ? (
                        a.owner === me ? (
                          <span className="tx-own">
                            {t("Twój test", "Your test")}
                          </span>
                        ) : (
                          t("Wymiana 1:1", "1:1 exchange")
                        )
                      ) : a.closed ? (
                        t("Zamknięty", "Closed")
                      ) : (
                        progress(a)
                      )}
                    </b>
                  </div>
                  <h2>{a.title}</h2>
                  <p className="line-clamp-3">{a.brief}</p>
                  <div className="mt-auto flex justify-between items-center gap-2 pt-3 border-t border-[var(--bc-line)]">
                    <small>
                      {a.username} · {new URL(a.url).hostname}
                    </small>
                    <strong>
                      {a.owner === me
                        ? t("Zarządzaj →", "Manage →")
                        : t("Zobacz →", "View →")}
                    </strong>
                  </div>
                </Link>
              );
            })}
          </div>
          {!rows.length && (
            <section className="tx-panel">
              <h2>
                {tab === "mine"
                  ? t("Nie masz jeszcze zleconych testów", "No requests yet")
                  : tab === "history"
                    ? t(
                        "Nie masz jeszcze wykonanych testów",
                        "No tests completed yet",
                      )
                    : t(
                        "Na razie nie ma nowych testów",
                        "No new tests right now",
                      )}
              </h2>
              <Link
                className="tx-secondary"
                href={tab === "history" ? "/testuj" : "/testuj?tab=new"}
              >
                {tab === "history"
                  ? t("Odkrywaj", "Explore")
                  : t("Dodaj projekt do testów", "Request a test")}
              </Link>
            </section>
          )}
          <div className="flex gap-6 py-5">
            {page > 1 && (
              <Link href={"/testuj?tab=" + tab + "&page=" + (page - 1)}>
                ← {t("Wstecz", "Previous")}
              </Link>
            )}
            {rows.length > 12 && (
              <Link href={"/testuj?tab=" + tab + "&page=" + (page + 1)}>
                {t("Dalej", "Next")} →
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  );
}
