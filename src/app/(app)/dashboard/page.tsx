import {History} from "@/components/crew/history"
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Topbar } from "@/components/layout/topbar";
import { DashboardVisitMarker } from "@/components/dashboard/dashboard-visit-marker";
import { AttentionList, ProfileProgress, QuickLinks } from "@/components/dashboard/dashboard-blocks";
import {Tile,savedIds} from "@/components/crew/cards";
import {listLaunches} from "@/server/data/launches";
import { BuilderCard } from "@/components/builders/builder-card";
import { SocialFeedCard } from "@/components/feed/social-feed-card";
import { getCurrentUser } from "@/lib/auth";
import { getRequestLocale } from "@/lib/site-server";
import { getProfileCompletion } from "@/lib/profile-completion";
import { computeMatch } from "@/lib/matching";
import { computeProjectMatch } from "@/lib/project-matching";
import { getProfileByUserId, listBuilderProfiles } from "@/server/data/profiles";
import { getDashboardSinceLastVisit } from "@/server/data/dashboard";
import { listFollowedProjectUpdates,getDashboardAttention } from "@/server/data/social-projects";
import { listProjects } from "@/server/data/projects";
import { listRecentSocialPosts } from "@/server/data/social-posts";
import type { Commitment, Goal, Level, RoleType } from "@/db/schema";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return { title: locale === "en" ? "Home - BuildCrew" : "Start - BuildCrew" };
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const locale = await getRequestLocale();
  const en = locale === "en";
  if (!user) redirect("/login");
  const profile = await getProfileByUserId(user.id);
  if (!profile) redirect("/onboarding");

  const [allProjects, allBuilders, attention, sinceLastVisit, socialFeed] = await Promise.all([
    listProjects({}, user.id),
    listBuilderProfiles(user.id),
    getDashboardAttention(user.id),
    getDashboardSinceLastVisit(user.id, 6),
    listRecentSocialPosts(user.id, 3),
  ]);
  const rankedProjects = allProjects
    .filter((project) => project.ownerId !== user.id)
    .map((project) => ({
      project,
      match: computeProjectMatch({preferences:profile.preferences,
        role: profile.role, level: profile.level, weeklyHours: profile.weeklyHours, skills: profile.skills, interests: profile.interests,
        languages: profile.languages, country: profile.country, workModePreference: profile.workModePreference,
      }, {
        commitment: project.commitment, interests: project.interests, technologies: project.technologies, collaborationMode: project.collaborationMode,
        projectLanguage: project.projectLanguage, country: project.country, marketScope: project.marketScope,
        openRoles: project.openRoles,
      }, locale),
    }))
    .sort((a, b) => b.match.score - a.match.score);
  const fallbackProjects = rankedProjects.slice(0, 4);
  const matchingBuilders = allBuilders
    .filter((builder) => builder.onboardingCompleted)
    .map((builder) => ({
      builder,
      match: computeMatch(
        { userId: profile.userId, username: profile.username, role: profile.role as RoleType | null, level: profile.level as Level | null, weeklyHours: profile.weeklyHours as Commitment | null, interests: profile.interests, goals: profile.goals as Goal[], skills: profile.skills, lookingFor: profile.lookingFor, languages: profile.languages, country: profile.country, workModePreference: profile.workModePreference, lastActiveAt: profile.lastActiveAt },
        { userId: builder.userId, username: builder.username, role: builder.role as RoleType | null, level: builder.level as Level | null, weeklyHours: builder.weeklyHours as Commitment | null, interests: builder.interests, goals: builder.goals as Goal[], skills: builder.skills, lookingFor: builder.lookingFor, languages: builder.languages, country: builder.country, workModePreference: builder.workModePreference, lastActiveAt: builder.lastActiveAt },
        locale,
      ),
    }))
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 3);
  const completion = getProfileCompletion(profile, locale);

  const [saved,week,updates]=await Promise.all([savedIds(user.id),listLaunches({tab:"week",viewerId:user.id}),listFollowedProjectUpdates(user.id,4)])
  return (
    <div>
      <Topbar title={en?"Discover":"Odkrywaj"}/>
      <DashboardVisitMarker/>
      <form action="/projects"><input className="crew-search" name="q" placeholder={en?"Find a project or technology":"Znajdź projekt lub technologię"}/></form>
      <div className="crew-tabs mt-3">{["","?sort=new","?pay=paid","?pay=free","?startup=1"].map((q,i)=><Link className={i?"crew-alt":"crew-btn"} href={i?"/projects"+q:"/dashboard"} key={q}>{(en?["For you","New","Paid","Unpaid","Startups"]:["Dla Ciebie","Najnowsze","Płatne","Bezpłatne","Startupy"])[i]}</Link>)}<Link className="crew-alt" href="/matches">{en?"Meet someone":"Poznaj ludzi"} ↗</Link></div>
      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start">
        {/* Main column */}
        <div className="min-w-0 space-y-10">
          <section>
            <SectionHeading title={en ? "Open projects" : "Otwarte projekty"} href="/projects" label={en ? "All projects" : "Wszystkie projekty"} />
            {fallbackProjects.length > 0 ? (
              <div className="mt-4 space-y-3">{fallbackProjects.map(({ project, match }) => <Tile key={project.id} p={project} en={en} saved={saved.has(project.id)} {...match}/>)}</div>
            ) : (
              <p className="mt-4 rounded-[var(--bc-radius-lg)] border border-dashed border-[var(--bc-line-strong)] px-5 py-8 text-center text-sm text-[var(--bc-muted)]">{en ? "No open projects yet." : "Brak otwartych projektów."}</p>
            )}
          </section>

          {sinceLastVisit.items.length > 0 ? (
            <section className="rounded-[var(--bc-radius-lg)] border border-[var(--bc-line)] bg-[var(--bc-surface)] shadow-[var(--bc-shadow-xs)]">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--bc-line)] px-5 py-4">
                <div>
                  <p className="bc-kicker">{en ? "Since your last visit" : "Od ostatniej wizyty"}</p>
                  <h2 className="mt-1 text-[17px] font-semibold tracking-[-0.01em] text-[var(--bc-ink)]">{sinceLastVisit.count} {en ? (sinceLastVisit.count === 1 ? "new item" : "new items") : (sinceLastVisit.count === 1 ? "nowa rzecz" : "nowe rzeczy")}</h2>
                </div>
                {sinceLastVisit.lastVisitedAt ? <p className="text-[12px] text-[var(--bc-faint)]">{en ? "since" : "od"} {sinceLastVisit.lastVisitedAt.toLocaleString(en ? "en-US" : "pl-PL", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</p> : null}
              </div>
              <div className="divide-y divide-[var(--bc-line)]">
                {sinceLastVisit.items.slice(0, 4).map((item) => (
                  <Link key={item.id} href={item.link ?? "/notifications"} className="grid gap-1 px-5 py-3.5 transition-colors hover:bg-[var(--bc-surface-subtle)] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-4">
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[var(--bc-ink)]">{item.title}</p>
                      {item.body ? <p className="mt-0.5 bc-truncate-2 text-[13px] leading-5 text-[var(--bc-muted)]">{item.body}</p> : null}
                    </div>
                    <span className="shrink-0 text-[12px] text-[var(--bc-faint)]">{item.createdAt.toLocaleTimeString(en ? "en-US" : "pl-PL", { hour: "2-digit", minute: "2-digit" })}</span>
                  </Link>
                ))}
              </div>
              {sinceLastVisit.count > 4 ? <div className="border-t border-[var(--bc-line)] px-5 py-3"><Link href="/notifications" className="text-[13px] font-medium text-[var(--bc-ink)] hover:underline">{en ? "View all new items →" : "Zobacz wszystkie nowe →"}</Link></div> : null}
            </section>
          ) : null}

          {matchingBuilders.length > 0 ? (
            <section>
              <SectionHeading title={en ? "People worth meeting" : "Ludzie, których warto poznać"} href="/builders" label={en ? "All people" : "Wszyscy ludzie"} />
              <div className="mt-4 space-y-3">
                {matchingBuilders.map(({ builder, match }) => (
                  <BuilderCard locale={locale} key={builder.userId} matchScore={match.score} matchReasons={match.reasons} builder={{ userId: builder.userId, username: builder.username, headline: builder.headline, avatarEmoji: builder.avatarEmoji, role: builder.role as RoleType | null, level: builder.level as Level | null, weeklyHours: builder.weeklyHours as Commitment | null, skills: builder.skills, interests: builder.interests, lookingFor: builder.lookingFor, languages: builder.languages, country: builder.country, city: builder.city, workModePreference: builder.workModePreference, lastActiveAt: builder.lastActiveAt, createdAt: builder.createdAt }} />
                ))}
              </div>
            </section>
          ) : null}

          {updates.length>0&&<section className="crew-panel grid gap-3"><h3>{en?"Following":"Obserwowane projekty"}</h3>{updates.map(x=><Link className="border-t pt-2" key={x.updateId} href={"/projects/"+x.projectId+"#updates"}><strong>{x.projectName}</strong><p className="line-clamp-2">{x.body}</p></Link>)}</section>}
          {socialFeed.length > 0 ? (
            <section>
              <SectionHeading title={en ? "Latest from the community" : "Najnowsze w społeczności"} href="/feed" label={en ? "Open community" : "Zobacz społeczność"} />
              <div className="mt-4 space-y-3">
                {socialFeed.map((item) => <SocialFeedCard key={`social-${item.id}`} item={item} locale={locale} viewerId={user.id} />)}
              </div>
            </section>
          ) : null}
        </div>

        {/* Side rail: sits above the lists on small screens, beside them on wide ones */}
        <aside className="space-y-4 xl:sticky xl:top-6 xl:order-none">
          <div className="crew-panel"><Link href="/profile"><h3>{profile.username}</h3>{profile.headline}</Link><div className="mt-3"><Link className="crew-alt" href="/invitations">{en?"Invitations":"Zaproszenia"} ↗</Link></div></div>
          {week.items.length>0&&<div className="crew-panel grid gap-3"><h3>{en?"Launches this week":"Premiery tygodnia"}</h3>{week.items.slice(0,4).map((w,i)=><Link key={w.id} href={"/launches/"+w.slug}><b className="crew-fit">{i+1}</b> {w.title}</Link>)}</div>}
          <AttentionList
            title={en ? "Inbox" : "Do ogarnięcia"}
            allClear={en ? "All clear" : "Wszystko ogarnięte"}
            rows={[
              { href: "/messages", icon: "messages", label: en ? "Messages" : "Wiadomości", value: attention.unreadMessages },
              { href: "/notifications", icon: "notifications", label: en ? "Notifications" : "Powiadomienia", value: attention.unreadNotifications },
              { href: "/my-projects", icon: "applications", label: en ? "Applications" : "Zgłoszenia", value: attention.pendingApplications },
            ]}
          />
          {!completion.complete ? (
            <ProfileProgress
              title={en ? "Your profile" : "Twój profil"}
              score={completion.score}
              missing={completion.missing}
              cta={en ? "Continue profile" : "Dokończ profil"}
              hint={completion.score <= 40 ? (en ? "Optional, but it improves recommendations and makes it easier for others to contact you." : "Opcjonalne, ale poprawia dopasowania i ułatwia innym kontakt.") : undefined}
            />
          ) : null}
          <History owner={user.id} en={en} items={allProjects.map(p=>({id:p.id,name:p.name}))}/><QuickLinks
            links={[
              { href: "/network", label: en ? "My network" : "Moja sieć" },
              { href: "/my-projects", label: en ? "My projects" : "Moje projekty" },
            ]}
          />
        </aside>
      </div>
    </div>
  );
}

function SectionHeading({ title, href, label }: { title: string; href: string; label: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h2 className="text-[22px] font-semibold leading-7 tracking-[-0.02em]">{title}</h2>
      <Link href={href} className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-[var(--bc-muted)] transition-colors hover:text-[var(--bc-ink)]">{label} <ArrowRight className="h-3.5 w-3.5" /></Link>
    </div>
  );
}
