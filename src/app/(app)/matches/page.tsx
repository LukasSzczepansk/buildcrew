import { and, eq, or } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { crewActions as c, conversations } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getRequestLocale } from "@/lib/site-server";
import { computeMatch } from "@/lib/matching";
import { computeProjectMatch } from "@/lib/project-matching";
import { labelsFor } from "@/lib/constants-i18n";
import { getProfileByUserId, listBuilderProfiles } from "@/server/data/profiles";
import { listProjects, listProjectsForOwner } from "@/server/data/projects";
import { Ad, Tile, Save } from "@/components/crew/cards";
import { Avatar } from "@/components/ui/avatar";
import { QuickInviteButton } from "@/components/builders/quick-invite-button";
import { Topbar } from "@/components/layout/topbar";
import { mark } from "@/server/actions/crew";

export default async function Matches({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; team?: string }>;
}) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  const locale = await getRequestLocale(),
    en = locale === "en",
    l = labelsFor(locale);
  const { tab = "people", team } = await searchParams;
  const [me, builders, projects, owned, actions, chats] = await Promise.all([
    getProfileByUserId(u.id),
    listBuilderProfiles(u.id),
    listProjects({}, u.id),
    listProjectsForOwner(u.id),
    db
      .select()
      .from(c)
      .where(or(eq(c.owner, u.id), and(eq(c.target, u.id), eq(c.kind, "interest"), eq(c.value, "like")))),
    db
      .select()
      .from(conversations)
      .where(or(eq(conversations.userLowId, u.id), eq(conversations.userHighId, u.id))),
  ]);
  if (!me) redirect("/onboarding");
  const selected = owned.find((p) => p.id === team);
  const status = (id: string) =>
    actions.find((a) => a.owner === u.id && a.target === id && ["person", "project"].includes(a.kind))?.value;
  const liked=(id:string)=>actions.some(a=>a.owner===u.id&&a.target===id&&a.kind==="interest");
  const saved = tab === "saved",
    mutual = tab === "mutual",
    skipped = tab === "skip";
  const accepts = (id: string) =>
    saved
      ? status(id) === "save"
      : skipped
        ? status(id) === "skip"
        : mutual
          ? liked(id) &&
            actions.some((a) => a.owner === id && a.target === u.id && a.kind === "interest")
          : !status(id)&&!liked(id);
  const people = builders
    .filter(
      (b) =>
        b.onboardingCompleted &&
        (selected ? !selected.members.some((m) => m.userId === b.userId) : accepts(b.userId)),
    )
    .map((b) => ({ b, m: selected ? computeProjectMatch(b, selected, locale) : computeMatch(me, b, locale) }))
    .sort((a, b) => b.m.score - a.m.score)
    .slice(0, selected || saved || mutual || skipped ? undefined : tab === "projects" ? 0 : 1);
  const offers = projects
    .filter((p) => (saved||p.ownerId !== u.id) && accepts(p.id))
    .map((p) => ({ p, m: computeProjectMatch(me, p, locale) }))
    .sort((a, b) => b.m.score - a.m.score)
    .slice(0, saved || skipped ? undefined : tab === "projects" ? 1 : 0);
  function controls(id: string, kind: string) {
    if (selected || mutual) return null;
    return (
      <div className="crew-tabs mt-3">
        {!saved && !skipped && (
          <form action={mark.bind(null, kind, id, "skip")}>
            <button className="crew-alt">{en ? "Pass" : "Pomiń"}</button>
          </form>
        )}
        {skipped ? (
          <form action={mark.bind(null, kind, id, "clear")}>
            <button className="crew-alt">{en ? "Restore" : "Przywróć"}</button>
          </form>
        ) : (
          kind === "person" && <Save id={id} kind={kind} saved={saved} en={en} />
        )}
        {kind === "person" ? (
          <form action={mark.bind(null, "person", id, "like")}>
            <button className="crew-btn">{en ? "Let's collaborate" : "Chcę współpracować"}</button>
          </form>
        ) : (
          <Link className="crew-btn" href={"/projects/" + id + "#roles"}>
            {en ? "View openings" : "Zobacz role"}
          </Link>
        )}
      </div>
    );
  }
  return (
    <>
      <Topbar
        title={selected?.name || (saved ? (en ? "Saved" : "Zapisane") : en ? "Matches" : "Dopasowania")}
      />
      <div className="mx-auto max-w-2xl space-y-4">
        <nav className="crew-tabs">
          {["people", "projects", "mutual", "saved", "skip"].map((t, i) => (
            <Link className={tab === t && !team ? "crew-btn" : "crew-alt"} key={t} href={"/matches?tab=" + t}>
              {
                (en
                  ? ["People", "Projects", "Mutual", "Saved", "Skipped"]
                  : ["Ludzie", "Projekty", "Wzajemne", "Zapisane", "Pominięte"])[i]
              }
            </Link>
          ))}
        </nav>
        {!selected && people.length > 0 && !mutual && (
          <p className="text-sm">
            {en
              ? "Mutual interest adds you to each other's contacts and opens chat."
              : "Gdy oboje wybierzecie współpracę, traficie do swoich kontaktów i otworzy się czat."}
          </p>
        )}
        {people.map(({ b, m }) => {
          const chat = chats.find((t) => t.userLowId === b.userId || t.userHighId === b.userId);
          return (
            <article className="crew-panel grid gap-3" key={b.userId}>
              <div className="flex items-center gap-3">
                <Avatar username={b.username} seed={b.userId} size="xl" />
                <div>
                  <h3>
                    <Link href={"/builders/" + b.userId}>{b.username} ↗</Link>
                  </h3>
                  {b.role && l.roles[b.role]} · {b.weeklyHours && l.commitments[b.weeklyHours]}
                </div>
                <b className="crew-fit ml-auto">{m.score}%</b>
              </div>
              <p>{b.bio || b.headline}</p>
              <strong>{b.skills.join(" · ")}</strong>
              <Ad p={b.preferences} en={en} />
              <small>{m.reasons.join(" · ")}</small>
              {selected && (
                <QuickInviteButton
                  targetUserId={b.userId}
                  projects={[{ id: selected.id, name: selected.name }]}
                />
              )}
              {mutual && chat && (
                <Link className="crew-btn" href={"/messages/" + chat.id}>
                  {en ? "Chat" : "Napisz wiadomość"}
                </Link>
              )}
              {controls(b.userId, "person")}
            </article>
          );
        })}
        {offers.map(({ p, m }) => (
          <div key={p.id}>
            <Tile p={p} en={en} saved={saved} {...m} />
            {controls(p.id, "project")}
          </div>
        ))}
        {!offers.length && !people.length && (
          <div className="crew-panel">
            {en ? "Nothing here yet." : "Na razie tu pusto."}{" "}
            <Link href="/projects">{en ? "Explore projects" : "Odkrywaj projekty"} ↗</Link>
          </div>
        )}
      </div>
    </>
  );
}
