import { isOpenToBuilding } from "@/lib/opportunities";
import Link from "next/link";
import { redirect } from "next/navigation";
import { pool } from "@/db";
import { getVerifiedCurrentUser } from "@/lib/auth";
import { getRequestLocale } from "@/lib/site-server";
import { labelsFor } from "@/lib/constants-i18n";
import { Mark, PrintProfile } from "@/components/studio-controls";
import { studioPost } from "@/server/actions/studio";
import { QuickInviteButton } from "@/components/builders/quick-invite-button";
import {
  listBuilderProfiles,
  getProfileByUserId,
} from "@/server/data/profiles";
import { computeMatch } from "@/lib/matching";
import { BuilderCard } from "@/components/builders/builder-card";
import { ProjectDeck } from "@/components/discovery/project-deck";
import type { RoleType } from "@/db/schema";

const box =
  "rounded-2xl border bg-[var(--bc-surface)] p-5 space-y-3 break-words";
const action =
  "rounded-xl bg-[var(--bc-accent)] text-black text-sm font-semibold px-4 py-2";
const visible = `not u.is_suspended and not exists(select 1 from blocks b where (b.blocker_id=$1::uuid and b.blocked_id=u.id) or (b.blocked_id=$1::uuid and b.blocker_id=u.id))`;
export default async function Studio({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; idea?: string }>;
}) {
  const u = await getVerifiedCurrentUser();
  if (!u) redirect("/login");
  const id = u.id,
    locale = await getRequestLocale(),
    en = locale === "en",
    labels = labelsFor(locale);
  const t = (a: string, b: string) => (en ? b : a);
  const nav: Record<string, string> = {
    saved: t("Zapisane", "Saved"),
    applications: t("Moje zgłoszenia", "Applications"),
    discover: t("Odkrywaj ludzi", "Discover people"),
    matches: t("Dopasowania", "Matches"),
    team: t("Dobierz zespół", "Team generator"),
    crew: t("Szukam ekipy", "Find a crew"),
    weekend: "Weekend Build",
    exchange: t("Wymiana umiejętności", "Skill exchange"),
    feedback: "Feedback Hub",
    portfolio: "Portfolio",
  };
  const q = await searchParams,
    tab =
      typeof q.tab === "string" && Object.hasOwn(nav, q.tab) ? q.tab : "saved";
  if(q.tab==="plans")redirect("/studio");
  const empty = (
    <div className={box}>
      <p>{t("Tutaj jeszcze nic nie ma.", "Nothing here yet.")}</p>
      <Link className="underline" href="/projects">
        {t("Przeglądaj projekty", "Browse projects")} ↗
      </Link>
    </div>
  );
  let content;
  if (tab === "saved" || tab === "matches") {
    const { rows } = await pool.query(
      `select s.kind,s.target,coalesce(p.name,b.username) title,coalesce(p.tagline,b.headline) subtitle
 from studio_items s left join projects p on p.id::text=s.target and s.kind='project' left join profiles b on b.user_id::text=s.target and s.kind in ('person','like')
 join users u on u.id=coalesce(p.owner_id,b.user_id) where s.user_id=$1::uuid and ${visible} and
 (case when $2='matches' then s.kind='like' and exists(select 1 from studio_items z where z.kind='like' and z.user_id=b.user_id and z.target=$1::text) else s.kind in ('person','project') end)
 order by s.updated_at desc`,
      [id, tab],
    );
    content = (
      <>
        {" "}
        {tab === "matches" && (
          <p>
            {t(
              "Zobaczysz tu osoby, które też wybrały „Chcę współpracować”.",
              "People who also chose to work with you appear here.",
            )}
          </p>
        )}
        {rows.length
          ? rows.map((r) => (
              <div key={r.kind + r.target} className={box}>
                <Link
                  className="block font-semibold"
                  href={
                    (r.kind === "project" ? "/projects/" : "/builders/") +
                    r.target
                  }
                >
                  {r.title} ↗
                </Link>
                <p className="text-sm">{r.subtitle}</p>
                <Mark kind={r.kind} target={r.target} />
              </div>
            ))
          : empty}
      </>
    );
  } else if (tab === "applications") {
    const { rows } = await pool.query(
      `select a.id,a.status,a.created_at,a.message,r.role_type,p.name,p.id pid from applications a join project_roles r on r.id=a.role_id join projects p on p.id=a.project_id join users u on u.id=p.owner_id where a.applicant_id=$1 and ${visible} order by a.created_at desc`,
      [id],
    );
    content = rows.length
      ? rows.map((r) => (
          <article key={r.id} className={box}>
            <div className="flex flex-wrap justify-between gap-3">
              <Link className="font-semibold" href={"/projects/" + r.pid}>
                {r.name} ↗
              </Link>
              <span className="rounded-full bg-[var(--bc-accent-soft)] px-3 py-1 text-xs">
                {r.status === "PENDING"
                  ? t("Oczekuje", "Pending")
                  : r.status === "ACCEPTED"
                    ? t("Przyjęte", "Accepted")
                    : t("Odrzucone", "Rejected")}
              </span>
            </div>
            <p className="text-sm">
              {labels.roles[r.role_type as RoleType]} ·{" "}
              {r.created_at.toLocaleDateString(en ? "en-GB" : "pl-PL")}
            </p>
            <p>{r.message}</p>
          </article>
        ))
      : empty;
  } else if (tab === "portfolio") {
    const me = await getProfileByUserId(id);
    const { rows } = await pool.query(
      `select p.name,p.tagline,p.outcome from projects p join project_members m on p.id=m.project_id where m.user_id=$1 and p.lifecycle_status='COMPLETED' union all select title,description,null from portfolio_items where user_id=$1 and project_id is null`,
      [id],
    );
    content = (
      <div className={box + " bc-portfolio-print"}>
        <PrintProfile />
        <h2 className="text-3xl font-semibold">{me?.username}</h2>
        <p>{me?.headline}</p>
        <p>{me?.bio}</p>
        <p>{me?.skills.join(" · ")}</p>
        {rows.map((r, i) => (
          <article key={i} className="break-inside-avoid border-t py-4">
            <strong>{r.name}</strong>
            <p>{r.tagline}</p>
            <p>{r.outcome}</p>
          </article>
        ))}
        <Link href="/profile" className="underline print:hidden">
          {t("Edytuj profil", "Edit profile")}
        </Link>
      </div>
    );
  } else if (tab === "team" || tab === "discover") {
    const me = await getProfileByUserId(id);
    if (!me) redirect("/onboarding");
    const owned = (
      await pool.query(
        "select id,name from projects where owner_id=$1 and entry_type='PROJECT' and lifecycle_status='ACTIVE'",
        [id],
      )
    ).rows.map((r) => ({ id: String(r.id), name: String(r.name) }));
    const idea = typeof q.idea === "string" ? q.idea.slice(0, 200) : "";
    const roles: RoleType[] = [
      /mobile|mobil|android|ios/i.test(idea)
        ? "MOBILE"
        : /machine|\bai\b|model|danych/i.test(idea)
          ? "AI_ML"
          : "FRONTEND",
      "BACKEND",
      "UI_UX",
      /sprzeda|market|sklep|shop/i.test(idea) ? "MARKETING" : "PRODUCT",
    ];
    const peoplePromise = tab === "discover" || idea ? listBuilderProfiles(id) : Promise.resolve([]);
    async function candidates(role?: RoleType) {
      return (await peoplePromise)
        .filter((b) => b.onboardingCompleted && (!role || (b.role === role &&
          isOpenToBuilding(b.lookingFor))))
        .map((b) => ({ b, ...computeMatch(me!, b, locale) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 24);
    }
    function card({
      b,
      score,
      reasons,
    }: Awaited<ReturnType<typeof candidates>>[number]) {
      return (
        <BuilderCard
          builder={b}
          locale={locale}
          matchScore={score}
          matchReasons={reasons}
          action={
            <>
              <Mark kind="like" target={b.userId} />
              <QuickInviteButton targetUserId={b.userId} projects={owned} />
            </>
          }
        />
      );
    }
    if (tab === "discover") {
      const people = await candidates();
      content = people.length ? (
        <ProjectDeck
          people
          en={en}
          cards={people.map((p) => ({
            id: p.b.userId,
            href: "/builders/" + p.b.userId,
            card: card(p),
          }))}
        />
      ) : (
        empty
      );
    } else {
      const team = idea
        ? await Promise.all(
            roles
              .filter((r) => r !== me.role)
              .map(async (r) => ({ r, p: (await candidates(r))[0] })),
          )
        : [];
      content = (
        <>
          <form className={box}>
            <input type="hidden" name="tab" value="team" />
            <label className="block">
              {t("Co budujesz?", "What are you building?")}
              <input
                className="mt-2 block w-full rounded-xl border p-3"
                required
                name="idea"
                maxLength={200}
                defaultValue={idea}
                placeholder={t(
                  "Aplikacja mobilna do planowania treningów",
                  "Mobile workout planner",
                )}
              />
            </label>
            <button className={action}>
              {t("Zaproponuj skład", "Suggest a team")}
            </button>
          </form>
          {team.length > 0 && (
            <>
              <p>
                {t(
                  "Propozycja na podstawie słów kluczowych, Twojej roli i dostępnych profili.",
                  "Based on keywords, your role and available profiles.",
                )}
              </p>
              <div className="grid gap-4 xl:grid-cols-2">
                {team.map(({ r, p }) => (
                  <div className="min-w-0" key={r}>
                    <h3 className="mb-2 font-semibold">{labels.roles[r]}</h3>
                    {p ? (
                      card(p)
                    ) : (
                      <Link className="underline" href={"/builders?role=" + r}>
                        {t(
                          "Brak otwartych kandydatów. Sprawdź katalog",
                          "No candidates. Browse directory",
                        )}
                      </Link>
                    )}
                  </div>
                ))}
              </div>
              <div className={box}>
                {t("Propozycja zaproszenia", "Invitation draft")}
                <p>
                  {t("Cześć! Tworzę projekt", "Hi! I'm working on")} „{idea}”.{" "}
                  {t(
                    "Czy masz czas porozmawiać o współpracy i ustalić warunki?",
                    "Would you like to discuss the role and terms?",
                  )}
                </p>
              </div>
            </>
          )}
        </>
      );
    }
  } else {
    const { rows } = await pool.query(
      `select s.user_id,s.body,b.username,s.updated_at from studio_items s join profiles b on b.user_id=s.user_id join users u on u.id=b.user_id where ${visible} and s.kind=$2 order by (s.user_id=$1) desc,s.updated_at desc limit 60`,
      [id, tab],
    );
    const own = rows.find((r) => r.user_id === id);
    const replies =
      tab === "feedback"
        ? (
            await pool.query(
              `select b.username,s.body,s.target,s.user_id from studio_items s join profiles b on b.user_id=s.user_id join users u on u.id=b.user_id where ${visible} and s.kind='reply' and (s.target=$1::text or s.user_id=$1::uuid)`,
              [id],
            )
          ).rows
        : [];
    function editor(kind: string, target: string, body: string, hint: string) {
      return (
        <form action={studioPost} className="space-y-2">
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="target" value={target} />
          <label className="block text-sm">
            {hint}
            <textarea
              required
              maxLength={650}
              className="mt-2 block w-full rounded-xl border p-3"
              name="body"
              defaultValue={body}
            />
          </label>
          <button className={action}>{t("Zapisz", "Save")}</button>
        </form>
      );
    }
    function remove(kind: string, target: string) {
      return (
        <form action={studioPost}>
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="target" value={target} />
          <button className="text-xs underline">{t("Usuń", "Remove")}</button>
        </form>
      );
    }
    content = (
      <>
        <div className={box}>
          {editor(
            tab,
            "self",
            own?.body ?? "",
            t(
              "Twoje ogłoszenie widoczne dla zalogowanych. Opisz potrzeby i dostępność.",
              "Your post is visible to members. Describe needs and availability.",
            ),
          )}
          {own && remove(tab, "self")}
        </div>
        {rows.map((r) => (
          <article key={r.user_id} className={box}>
            <Link href={"/builders/" + r.user_id} className="font-semibold">
              {r.username} ↗
            </Link>
            <p className="whitespace-pre-wrap">{r.body}</p>
            {r.user_id !== id && <Mark kind="person" target={r.user_id} />}
            {tab === "feedback" &&
              (r.user_id === id ? (
                replies
                  .filter((a) => a.target === id)
                  .map((a) => (
                    <p className="border-t py-2" key={a.user_id}>
                      <b>{a.username}</b> {a.body}
                    </p>
                  ))
              ) : (
                <details>
                  <summary className="cursor-pointer">
                    {t("Opinia dla autora", "Private feedback")}
                  </summary>
                  {editor(
                    "reply",
                    r.user_id,
                    replies.find((a) => a.target === r.user_id)?.body ?? "",
                    t("Co poprawić?", "What could improve?"),
                  )}
                  {replies.some((a) => a.target === r.user_id) &&
                    remove("reply", r.user_id)}
                </details>
              ))}
          </article>
        ))}
      </>
    );
  }
  return (
    <div className="space-y-5"><div className="flex flex-wrap gap-4 text-sm print:hidden"><Link href="/launches/mine">{t("Moje premiery","My launches")}</Link><Link href="/launches?tab=saved">{t("Zapisane premiery","Saved launches")}</Link><Link href="/launches?tab=following">{t("Obserwowane","Following")}</Link></div>
      <header className="rounded-3xl bg-[#1c231f] p-6 text-white print:hidden">
        <p className="text-xs uppercase tracking-widest text-[#c8f169]">
          BuildCrew / Studio
        </p>
        <h1 className="my-4 text-3xl font-semibold">{nav[tab]}</h1>
        <nav className="flex flex-wrap gap-2">
          {Object.entries(nav).map(([v, n]) => (
            <Link
              aria-current={v === tab ? "page" : undefined}
              className="rounded-full border border-white/25 px-3 py-2 text-xs hover:border-white aria-[current=page]:bg-[#c8f169] aria-[current=page]:text-black"
              key={v}
              href={"/studio?tab=" + v}
            >
              {n}
            </Link>
          ))}
        </nav>
      </header>
      {content}
    </div>
  );
}
