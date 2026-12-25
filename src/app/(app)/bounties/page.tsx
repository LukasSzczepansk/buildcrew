import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import {
  Bookmark,
  BriefcaseBusiness,
  Code2,
  Palette,
  Film,
  PenTool,
  Smartphone,
  Layout,
  SlidersHorizontal,
} from "lucide-react";
import { pool } from "@/db";
import { getVerifiedCurrentUser } from "@/lib/auth";
import { getRequestLocale } from "@/lib/site-server";
import { isUuid } from "@/lib/security";
import { fields, stages, label, enabled, duration } from "@/lib/modules";
import { taskAction } from "@/server/actions/modules";
import { Shell, Hidden } from "@/components/modules/shell";
import { Submit } from "@/components/modules/controls";
import { getProfileByUserId } from "@/server/data/profiles";
export const metadata = { title: "Bounties | BuildCrew" };
const icons = {
  code: Code2,
  design: Palette,
  ux: Layout,
  video: Film,
  test: Smartphone,
  text: PenTool,
  other: BriefcaseBusiness,
};
export default async function Bounties({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  if (!enabled.bounties) notFound();
  const [u, q, locale] = await Promise.all([
    getVerifiedCurrentUser(),
    searchParams,
    getRequestLocale(),
  ]);
  if (!u) redirect("/login");
  const me = u.id,
    en = locale === "en",
    t = (a: string, b: string) => (en ? b : a);
  const v = (key: string) =>
    typeof q[key] === "string" ? q[key].trim().slice(0, 100) : "";
  const tab = v("tab"),
    id = v("id"),
    kind = Object.hasOwn(fields, v("kind")) ? v("kind") : "",
    sort = v("sort");
  const opts = Object.keys(fields).map((k) => (
    <option key={k} value={k}>
      {label(fields, k, en)}
    </option>
  ));
  const shell = (body: React.ReactNode) => (
    <Shell
      name="Bounties"
      en={en}
      error={q.error}
      title={id || tab === "new" ? t("Wszystkie zadania", "All tasks") : ""}
      action={t("Dodaj zadanie", "Post task")}
    >
      {body}
    </Shell>
  );
  const info = t(
    "Warunki i płatność ustalacie bezpośrednio. BuildCrew nie pobiera pieniędzy ani nie gwarantuje zapłaty.",
    "Arrange terms and payment directly. BuildCrew does not handle funds or guarantee payment.",
  );
  if (tab === "new")
    return shell(
      <form className="m14-panel m14-form" action={taskAction}>
        <input type="hidden" name="op" value="new" />
        <h2>{t("Nowe zadanie", "New task")}</h2>
        <label>
          {t("Tytuł", "Title")}
          <input name="title" required minLength={3} maxLength={90} />
        </label>
        <label>
          {t("Kategoria", "Category")}
          <select name="kind">{opts}</select>
        </label>
        <label>
          {t(
            "Opis, termin i kryteria odbioru",
            "Description, deadline and acceptance criteria",
          )}
          <textarea name="body" minLength={10} maxLength={2000} required />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            {t("Budżet w zł", "Budget in PLN")}
            <input type="number" name="price" min={1} max={100000} required />
          </label>
          <label>
            {t("Szacowany czas w minutach", "Estimated minutes")}
            <input type="number" name="minutes" min={1} max={43200} required />
          </label>
        </div>
        <p>{info}</p>
        <Submit>{t("Opublikuj zadanie", "Publish task")}</Submit>
      </form>,
    );
  const scopes: Record<string, string> = {
    mine: "t.owner_id=$1",
    applied: "my.task is not null",
    work: "$1 in (t.worker,t.owner_id) and t.stage in ('work','review')",
    saved: "pin.task is not null",
    quick: "t.stage='open' and t.minutes<=30",
    all: "t.stage='open'",
    personal: "t.stage='open' and t.owner_id<>$1",
  };
  const view = Object.hasOwn(scopes, tab) ? tab : "all";
  const select = `select t.id,t.title,t.price,t.kind,t.minutes,t.stage,t.created,t.owner_id,p.username,pin.task is not null saved,my.task is not null applied,(select count(*)::int from bc_offers where task=t.id) offers ${id ? ",t.body,t.worker,case when $1 in(t.worker,t.owner_id) then t.delivery end as delivery" : ""}
 from bc_tasks t join profiles p on p.user_id=t.owner_id join users u on u.id=t.owner_id
 left join bc_pins pin on pin.task=t.id and pin.person=$1 left join bc_offers my on my.task=t.id and my.applicant=$1
 where not u.is_suspended and not exists(select 1 from blocks where (blocker_id=$1 and blocked_id=t.owner_id) or (blocked_id=$1 and blocker_id=t.owner_id)) and `;
  function pin(task: string, saved: boolean) {
    return (
      <form action={taskAction}>
        <Hidden op={saved ? "unsave" : "save"} id={task} />
        <button
          className="m14-pin"
          aria-pressed={saved}
          aria-label={
            saved ? t("Usuń z zapisanych", "Unsave") : t("Zapisz", "Save")
          }
        >
          <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
        </button>
      </form>
    );
  }
  if (id) {
    if (!isUuid(id)) notFound();
    const {
      rows: [r],
    } = await pool.query(select + "t.id=$2", [me, id]);
    if (!r) notFound();
    const owner = r.owner_id === me,
      worker = r.worker === me;
    const { rows: offers } = await pool.query(
      `select o.body,p.username,o.applicant from bc_offers o join profiles p on p.user_id=o.applicant join users u on u.id=o.applicant where o.task=$1 and ($2 or o.applicant=$3) and not u.is_suspended`,
      [id, owner, me],
    );
    function action(op: string, text: string, confirm?: string) {
      return (
        <form action={taskAction}>
          <Hidden id={id} op={op} />
          <Submit secondary confirmText={confirm}>
            {text}
          </Submit>
        </form>
      );
    }
    return shell(
      <article className="m14-panel m14-narrow space-y-5">
        <div className="m14-between">
          <h2>{r.title}</h2>
          {pin(id, r.saved)}
        </div>
        <Link href={"/builders/" + r.owner_id}>@{r.username} ↗</Link>
        <div className="m14-between">
          <strong>{r.price} zł</strong>
          <span>{duration(r.minutes, en)}</span>
          <span>{label(fields, r.kind, en)}</span>
          <span>{label(stages, r.stage, en)}</span>
        </div>
        <p className="whitespace-pre-wrap">{r.body}</p>
        <p className="border-t pt-4">{info}</p>
        {!owner && !r.applied && r.stage === "open" && (
          <form className="m14-form" action={taskAction}>
            <Hidden id={id} op="apply" />
            <label>
              {t("Twoje zgłoszenie", "Your proposal")}
              <textarea name="body" minLength={5} maxLength={900} required />
            </label>
            <Submit>{t("Wyślij zgłoszenie", "Apply")}</Submit>
          </form>
        )}
        {owner && (
          <h3>
            {t("Zgłoszenia", "Applications")} · {offers.length}
          </h3>
        )}
        {offers.map((a) => (
          <div key={a.applicant} className="border-t pt-3 space-y-2">
            <Link href={"/builders/" + a.applicant}>@{a.username} ↗</Link>
            <p>{a.body}</p>
            {r.worker === a.applicant && (
              <b>{t("Wybrany wykonawca", "Selected")}</b>
            )}
            {owner && r.stage === "open" && (
              <form action={taskAction}>
                <Hidden id={id} op="select" />
                <input type="hidden" name="worker" value={a.applicant} />
                <Submit
                  confirmText={t(
                    "Potwierdzasz wybór wykonawcy?",
                    "Confirm selection?",
                  )}
                >
                  {t("Wybierz wykonawcę", "Select applicant")}
                </Submit>
              </form>
            )}
          </div>
        ))}
        {owner &&
          r.stage === "open" &&
          action(
            "cancel",
            t("Anuluj zadanie", "Cancel task"),
            t("Anulować zadanie?", "Cancel task?"),
          )}
        {r.delivery && (
          <div className="border-t pt-4">
            <h3>{t("Przesłana praca", "Submission")}</h3>
            <p className="whitespace-pre-wrap">{r.delivery}</p>
          </div>
        )}
        {worker && r.stage === "work" && (
          <form className="m14-form" action={taskAction}>
            <Hidden id={id} op="deliver" />
            <label>
              {t("Opis rezultatu i link do pracy", "Result and link")}
              <textarea name="body" required minLength={5} maxLength={1500} />
            </label>
            <Submit>{t("Przekaż do odbioru", "Submit work")}</Submit>
          </form>
        )}
        {owner && r.stage === "review" && (
          <div className="m14-between">
            {action("revise", t("Do poprawy", "Request changes"))}
            {action(
              "accept",
              t("Zaakceptuj pracę", "Accept work"),
              t("Zakończyć zlecenie?", "Complete task?"),
            )}
          </div>
        )}
      </article>,
    );
  }
  const low = Number(v("budget")) || 0,
    profile = view === "personal" ? await getProfileByUserId(me) : null;
  const terms = [...(profile?.skills ?? []), ...(profile?.interests ?? [])]
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const ordering =
    sort === "price"
      ? "t.price desc,"
      : sort === "time"
        ? "t.minutes asc,"
        : view === "personal"
          ? "matches desc,"
          : "";
  const page = Math.min(1000, Math.max(1, parseInt(v("page")) || 1));
  const { rows } = await pool.query(
    select.replace(
      "select t.id,",
      "select (select count(*) from unnest($6::text[]) x where strpos(lower(t.title||' '||t.body||' '||t.kind),x)>0) matches,t.id,",
    ) +
      scopes[view] +
      ` and ($2='' or t.kind=$2) and t.price>=$3 and strpos(lower(t.title||' '||t.body||' '||p.username),lower($4))>0 order by ${ordering}t.created desc,t.id limit 21 offset $5`,
    [
      me,
      kind,
      Math.min(100000, Math.max(0, Math.round(low))),
      v("q"),
      (page - 1) * 20,
      terms,
    ],
  );
  const url = (tab: string, n = 1) =>
    "/bounties?" +
    new URLSearchParams({
      tab,
      q: v("q"),
      kind,
      budget: v("budget"),
      sort,
      page: String(n),
    });
  const titles: Record<string, string> = {
    mine: t("Moje zlecenia", "My listings"),
    applied: t("Moje zgłoszenia", "Applications"),
    work: t("W realizacji", "In progress"),
    saved: t("Zapisane", "Saved"),
  };
  return shell(
    <>
      <form key={url(view, page)} className="m14-filters">
        <input type="hidden" name="tab" value={view} />
        <input
          name="q"
          defaultValue={v("q")}
          aria-label={t("Szukaj zadania", "Search tasks")}
          placeholder={t("Szukaj zadania", "Search tasks")}
        />
        <select
          name="kind"
          aria-label={t("Kategoria", "Category")}
          defaultValue={kind}
        >
          <option value="">{t("Kategoria", "Category")}</option>
          {opts}
        </select>
        <select
          name="budget"
          aria-label={t("Budżet", "Budget")}
          defaultValue={v("budget")}
        >
          <option value="">{t("Budżet", "Budget")}</option>
          {[25, 50, 100, 250, 500].map((n) => (
            <option value={n} key={n}>
              ≥ {n} zł
            </option>
          ))}
        </select>
        <select
          aria-label={t("Kolejność", "Sort")}
          name="sort"
          defaultValue={sort}
        >
          <option value="">
            {view === "personal"
              ? t("Dopasowanie", "Match")
              : t("Najnowsze", "Newest")}
          </option>
          <option value="price">
            {t("Najwyższy budżet", "Highest budget")}
          </option>
          <option value="time">{t("Najkrótsze", "Shortest")}</option>
        </select>
        <button className="m14-secondary">
          <SlidersHorizontal size={15} />
          {t("Filtruj", "Filter")}
        </button>
      </form>
      {titles[view] ? (
        <h2 className="mb-5">{titles[view]}</h2>
      ) : (
        <nav className="bc13-tabs mb-6">
          {[
            ["personal", t("Dla Ciebie", "For you")],
            ["all", t("Wszystkie", "All")],
            ["quick", t("Do 30 minut", "Up to 30 min")],
          ].map(([k, l]) => (
            <Link
              aria-current={view === k ? "page" : undefined}
              key={k}
              href={url(k)}
            >
              {l}
            </Link>
          ))}
        </nav>
      )}
      {rows.length ? (
        <div className="m14-board">
          <div className="m14-task m14-labels">
            <span>{t("Zadanie", "Task")}</span>
            <span>{t("Czas pracy", "Time")}</span>
            <span>{t("Zgłoszenia", "Applications")}</span>
            <span>{t("Budżet", "Budget")}</span>
          </div>
          {rows.slice(0, 20).map((r) => {
            const Icon =
              icons[r.kind as keyof typeof icons] || BriefcaseBusiness;
            return (
              <div className="m14-task" key={r.id}>
                <Link className="m14-tasklink" href={"/bounties?id=" + r.id}>
                  <i>
                    <Icon size={22} />
                  </i>
                  <strong>
                    {r.title}
                    <small>
                      {r.username} · {label(fields, r.kind, en)}
                      {r.stage !== "open"
                        ? " · " + label(stages, r.stage, en)
                        : ""}
                    </small>
                  </strong>
                </Link>
                <span>{duration(r.minutes, en)}</span>
                <span>
                  {r.offers}
                  <em className="sm:hidden"> · {t("zgł.", "apps")}</em>
                </span>
                <b>{r.price} zł</b>
                {pin(r.id, r.saved)}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="m14-empty">
          <BriefcaseBusiness size={30} />
          <h2>{t("Nie ma tu jeszcze zadań", "No tasks here yet")}</h2>
          <Link href="/bounties">{t("Wszystkie zadania", "All tasks")} →</Link>
        </div>
      )}
      <div className="m14-between mt-4">
        {page > 1 && (
          <Link href={url(view, page - 1)}>← {t("Wstecz", "Back")}</Link>
        )}
        {rows.length > 20 && (
          <Link href={url(view, page + 1)}>{t("Dalej", "Next")} →</Link>
        )}
      </div>
      <p className="mt-4">{info}</p>
    </>,
  );
}
