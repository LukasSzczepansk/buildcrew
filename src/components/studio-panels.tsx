import Link from "next/link";
import { pool } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { review, moveApplicant } from "@/server/actions/studio";
import { stages } from "@/lib/studio";
type Props = { id: string; en: boolean };
export async function Pulse({ id, en }: Props) {
  const {
    rows: [r],
  } = await pool.query(
    `select
 (select count(*) from studio_items where kind='profileView' and target=$1::text and updated_at>now()-interval '30 days') views,
 (select count(distinct s.user_id) from studio_items s join projects p on p.id::text=s.target where p.owner_id=$1::uuid and s.kind='projectView' and s.updated_at>now()-interval '30 days') visitors,
 (select count(*) from applications where applicant_id=$1::uuid and status='PENDING') pending,
 (select count(*) from project_invites where invitee_id=$1::uuid and status='PENDING') invites`,
    [id],
  );
  const cards = [
    [en ? "Profile visitors" : "Odwiedzili profil", r.views, "/profile"],
    [
      en ? "Project visitors" : "Odwiedzili projekty",
      r.visitors,
      "/my-projects",
    ],
    [
      en ? "Applications pending" : "Wysłane i oczekujące",
      r.pending,
      "/studio?tab=applications",
    ],
    [en ? "Invites" : "Zaproszenia", r.invites, "/invitations"],
  ];
  return (
    <div className="mb-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map(([label, n, href]) => (
          <Link
            className="rounded-2xl border bg-[var(--bc-surface)] p-4 transition hover:-translate-y-0.5 first:bg-[var(--bc-accent-soft)]"
            key={href}
            href={href}
          >
            <span className="text-xs font-medium">{label} ↗</span>
            <strong className="mt-2 block text-3xl tabular-nums">{n}</strong>
          </Link>
        ))}
      </div>
      <p className="mt-2 text-xs text-[var(--bc-muted)]">
        {en
          ? "Visitors: unique signed-in accounts with analytics consent over 30 days."
          : "Odwiedzający z ostatnich 30 dni. Liczymy unikalne konta ze zgodą na analitykę."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        {[
          ["/studio?tab=team", en ? "Build a team" : "Dobierz zespół"],
          ["/studio?tab=crew", en ? "Find a crew" : "Szukam ekipy"],
          ["/studio?tab=feedback", "Feedback Hub"],
          ["/projects?view=deck", en ? "Discover" : "Odkrywaj"],
        ].map(([href, name]) => (
          <Link
            className="rounded-full border px-4 py-2 hover:bg-[var(--bc-accent-soft)]"
            key={href}
            href={href}
          >
            {name}
          </Link>
        ))}
      </div>
    </div>
  );
}
export async function Reputation({ id, en }: Props) {
  const {
    rows: [r],
  } = await pool.query(
    `select count(*) filter(where p.lifecycle_status='COMPLETED') done,count(*) filter(where m.collaboration_status='CONFIRMED') confirmed,count(*) filter(where p.owner_id=m.user_id) founded,(select count(*) from collaboration_endorsements where reviewee_id=$1) reviews from project_members m join projects p on p.id=m.project_id where m.user_id=$1`,
    [id],
  );
  return (
    <div className="my-4 flex flex-wrap gap-2 text-xs">
      {[
        Number(r.founded) > 0 ? "Project Founder" : "",
        Number(r.done) > 0 ? "First Build" : "",
        Number(r.confirmed) >= 5 ? "Team Player" : "",
        r.done + (en ? " completed" : " ukończonych"),
        r.confirmed + (en ? " confirmed" : " potwierdzonych współprac"),
        r.reviews + (en ? " recommendations" : " rekomendacji"),
      ]
        .filter(Boolean)
        .map((t) => (
          <span
            key={t}
            className="rounded-lg bg-[var(--bc-surface-2)] px-3 py-2"
          >
            {t}
          </span>
        ))}
    </div>
  );
}
export async function Pipeline({ id, en }: Props) {
  const user = await getCurrentUser();
  if (!user) return null;
  const { rows } = await pool.query(
    `select a.id,a.pipeline_stage,a.owner_note,b.username from applications a join projects p on p.id=a.project_id join profiles b on b.user_id=a.applicant_id where p.id=$1 and p.owner_id=$2 and a.status='PENDING' order by a.created_at desc`,
    [id, user.id],
  );
  const names = en
    ? ["New", "Interview", "Trial"]
    : ["Nowe", "Rozmowa", "Zadanie próbne"];
  if (!rows.length) return null;
  return (
    <section className="my-5 grid gap-3 lg:grid-cols-3">
      {stages.map((s, i) => (
        <div
          key={s}
          className="rounded-2xl border bg-[var(--bc-surface-subtle)] p-3"
        >
          <h2 className="mb-2 font-semibold">
            {names[i]} · {rows.filter((r) => r.pipeline_stage === s).length}
          </h2>
          {rows
            .filter((r) => r.pipeline_stage === s)
            .map((r) => (
              <form
                action={moveApplicant}
                key={r.id}
                className="mb-2 grid gap-2 rounded-xl border bg-[var(--bc-surface)] p-3 text-sm"
              >
                <strong>{r.username}</strong>
                <input type="hidden" name="id" value={r.id} />
                <select
                  aria-label={en ? "Stage" : "Etap"}
                  className="rounded border bg-inherit p-2"
                  name="stage"
                  defaultValue={s}
                >
                  {stages.map((v, j) => (
                    <option value={v} key={v}>
                      {names[j]}
                    </option>
                  ))}
                </select>
                <textarea
                  className="rounded border p-2"
                  maxLength={500}
                  defaultValue={r.owner_note ?? ""}
                  name="note"
                  placeholder={en ? "Private note" : "Prywatna notatka"}
                />
                <button className="rounded-lg bg-[var(--bc-accent)] p-2 text-black">
                  {en ? "Save" : "Zapisz"}
                </button>
              </form>
            ))}
        </div>
      ))}
    </section>
  );
}
export async function Ratings({
  id,
  en,
  shared,
}: {
  id: string;
  en: boolean;
  shared: { id: string; name: string }[];
}) {
  const viewer = await getCurrentUser();
  if (!viewer) return null;
  const names = en
    ? [
        "Communication",
        "Timeliness",
        "Commitment",
        "Skills",
        "Teamwork",
        "Work together again",
      ]
    : [
        "Komunikacja",
        "Terminowość",
        "Zaangażowanie",
        "Umiejętności",
        "Praca zespołowa",
        "Chęć kolejnej współpracy",
      ];
  const { rows } = await pool.query(
    `select r.scores from studio_reviews r where r.subject_id=$1 and (r.created_at<=now()-interval '14 days' or exists(select 1 from studio_reviews s where s.project_id=r.project_id and s.author_id=r.subject_id and s.subject_id=r.author_id))`,
    [id],
  );
  const done = new Set(
    (
      await pool.query(
        "select project_id from studio_reviews where author_id=$1 and subject_id=$2",
        [viewer.id, id],
      )
    ).rows.map((r) => r.project_id),
  );
  if (!rows.length && !shared.length) return null;
  return (
    <section className="mb-4 space-y-3 rounded-xl border p-4 text-sm">
      <h3 className="font-semibold">
        {en ? "Collaboration ratings" : "Oceny współpracy"} · {rows.length}
      </h3>
      {rows.length > 0 && (
        <div className="grid gap-3 md:grid-cols-3">
          {names.map((name, i) => (
            <div key={name}>
              {name}{" "}
              <b>
                {(
                  rows.reduce((n, r) => n + r.scores[i], 0) / rows.length
                ).toFixed(1)}
                /5
              </b>
            </div>
          ))}
        </div>
      )}
      {shared.map((p) => (
        <details key={p.id}>
          <summary className="cursor-pointer">
            {p.name} ·{" "}
            {done.has(p.id)
              ? en
                ? "Submitted"
                : "Wysłano"
              : en
                ? "Rate collaboration"
                : "Oceń współpracę"}
          </summary>
          <p className="my-3">
            {en
              ? "One submission. Scores appear after both reviews or after 14 days."
              : "Ocena jest jednorazowa. Wyniki pojawią się po obu ocenach lub po 14 dniach."}
          </p>
          {!done.has(p.id) && (
            <form action={review} className="grid gap-3 md:grid-cols-3">
              <input type="hidden" name="project" value={p.id} />
              <input type="hidden" name="target" value={id} />
              {names.map((name, i) => (
                <label key={name}>
                  {name}{" "}
                  <select
                    className="rounded border bg-[var(--bc-surface)] p-2"
                    name={"score" + i}
                    required
                    defaultValue=""
                  >
                    <option value="">-</option>
                    {[1, 2, 3, 4, 5].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              ))}
              <button className="rounded-xl bg-[var(--bc-accent)] p-2 text-black">
                {en ? "Submit" : "Wyślij"}
              </button>
            </form>
          )}
        </details>
      ))}
    </section>
  );
}
