import { Mark } from "@/components/studio-controls";
import { Avatar } from "@/components/ui/avatar";
import { labelsFor } from "@/lib/constants-i18n";
import { listLaunches } from "@/server/data/launches";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Topbar } from "@/components/layout/topbar";

import { DashboardVisitMarker } from "@/components/dashboard/dashboard-visit-marker";
import { getCurrentUser } from "@/lib/auth";
import { getRequestLocale } from "@/lib/site-server";
import { getProfileCompletion } from "@/lib/profile-completion";
import { computeMatch } from "@/lib/matching";
import { computeProjectMatch } from "@/lib/project-matching";
import {
  getProfileByUserId,
  listBuilderProfiles,
} from "@/server/data/profiles";
import { listProjects } from "@/server/data/projects";
import type { Commitment, Goal, Level, RoleType } from "@/db/schema";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return {
    title: locale === "en" ? "Discover - BuildCrew" : "Odkrywaj - BuildCrew",
  };
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const locale = await getRequestLocale();
  const en = locale === "en";
  if (!user) redirect("/login");
  const profile = await getProfileByUserId(user.id);
  if (!profile) redirect("/onboarding");

  const [allProjects, allBuilders, weekly] = await Promise.all([
    listProjects({ limit: 32, openOnly: true }, user.id),
    listBuilderProfiles(user.id, { limit: 24 }),
    listLaunches({ tab: "week", viewerId: user.id }),
  ]);
  const rankedProjects = allProjects
    .filter((project) => project.ownerId !== user.id)
    .map((project) => ({
      project,
      match: computeProjectMatch(
        {
          goals: profile.goals,
          role: profile.role,
          level: profile.level,
          weeklyHours: profile.weeklyHours,
          skills: profile.skills,
          interests: profile.interests,
          languages: profile.languages,
          country: profile.country,
          workModePreference: profile.workModePreference,
        },
        {
          character: project.character,
          updatedAt: project.updatedAt,
          commitment: project.commitment,
          interests: project.interests,
          technologies: project.technologies,
          collaborationMode: project.collaborationMode,
          projectLanguage: project.projectLanguage,
          country: project.country,
          marketScope: project.marketScope,
          openRoles: project.openRoles.map((role) => ({
            roleType: role.roleType,
            preferredLevel: role.preferredLevel,
            skills: role.skills,
          })),
        },
        locale,
      ),
    }))
    .sort((a, b) => b.match.score - a.match.score);
  const fallbackProjects = rankedProjects.slice(0, 4);
  const matchingBuilders = allBuilders
    .filter((builder) => builder.onboardingCompleted)
    .map((builder) => ({
      builder,
      match: computeMatch(
        {
          userId: profile.userId,
          username: profile.username,
          role: profile.role as RoleType | null,
          level: profile.level as Level | null,
          weeklyHours: profile.weeklyHours as Commitment | null,
          interests: profile.interests,
          goals: profile.goals as Goal[],
          skills: profile.skills,
          lookingFor: profile.lookingFor,
          languages: profile.languages,
          country: profile.country,
          workModePreference: profile.workModePreference,
          lastActiveAt: profile.lastActiveAt,
        },
        {
          userId: builder.userId,
          username: builder.username,
          role: builder.role as RoleType | null,
          level: builder.level as Level | null,
          weeklyHours: builder.weeklyHours as Commitment | null,
          interests: builder.interests,
          goals: builder.goals as Goal[],
          skills: builder.skills,
          lookingFor: builder.lookingFor,
          languages: builder.languages,
          country: builder.country,
          workModePreference: builder.workModePreference,
          lastActiveAt: builder.lastActiveAt,
        },
        locale,
      ),
    }))
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 3);
  const completion = getProfileCompletion(profile, locale);

  const t = (a: string, b: string) => (en ? b : a),
    labels = labelsFor(locale);
  return (
    <div className="m14">
      <DashboardVisitMarker />
      <Topbar title={t("Odkrywaj", "Discover")} />
      <nav className="bc13-tabs mb-7">
        {[
          ["/discover", t("Dla Ciebie", "For you")],
          ["/builders", t("Ludzie", "People")],
          ["/projects", t("Projekty", "Projects")],
          ["/launches", t("Premiery", "Launches")],
        ].map(([url, name]) => (
          <Link
            aria-current={url === "/discover" ? "page" : undefined}
            key={url}
            href={url}
          >
            {name}
          </Link>
        ))}
      </nav>
      <div className="m14-discover">
        <div className="min-w-0">
          <h2 className="mb-4">{t("Ludzie do poznania", "People to meet")}</h2>
          <section className="m14-board">
            {matchingBuilders.map(({ builder: b }) => (
              <div key={b.userId} className="m14-row">
                <Avatar username={b.username} seed={b.userId} size="lg" />
                <strong>
                  <Link href={"/builders/" + b.userId}>{b.username}</Link>
                  <small>{b.role ? labels.roles[b.role] : b.headline}</small>
                  <small>{b.skills.slice(0, 3).join(" · ")}</small>
                </strong>
                <Link className="m14-secondary" href={"/builders/" + b.userId}>
                  {t("Profil", "Profile")}
                </Link>
                <Mark kind="person" target={b.userId} />
              </div>
            ))}
            {!matchingBuilders.length && (
              <Link className="m14-row" href="/builders">
                {t("Przeglądaj profile", "Browse profiles")} →
              </Link>
            )}
          </section>
          <h2 className="mb-4 mt-7">
            {t("Otwarte projekty", "Open projects")}
          </h2>
          <section className="m14-board">
            {fallbackProjects.map(({ project: p }) => (
              <div className="m14-row" key={p.id}>
                <i>{p.name.slice(0, 2).toUpperCase()}</i>
                <strong>
                  <Link href={"/projects/" + p.id}>{p.name}</Link>
                  <small>{p.tagline}</small>
                  <small>
                    {p.openRoles
                      .slice(0, 2)
                      .map((r) => labels.roles[r.roleType])
                      .join(" · ")}
                  </small>
                </strong>
                <Mark kind="project" target={p.id} />
              </div>
            ))}
            {!fallbackProjects.length && (
              <Link className="m14-row" href="/projects">
                {t("Zobacz projekty", "Browse projects")} →
              </Link>
            )}
          </section>
        </div>
        <aside className="min-w-0 space-y-5">
          <section className="m14-panel">
            <div className="m14-between">
              <h2>{t("Twój profil", "Your profile")}</h2>
              <strong>{completion.score}%</strong>
            </div>
            <progress
              max={100}
              value={completion.score}
              aria-label={t("Twój profil", "Your profile")}
            />
            <Link
              className="text-sm text-[var(--bc-accent-ink)]"
              href="/profile#edit-profile"
            >
              {completion.complete
                ? t("Edytuj profil", "Edit profile")
                : t("Uzupełnij profil", "Complete profile")}{" "}
              →
            </Link>
          </section>
          <section className="m14-board">
            <h2 className="p-5">
              {t("Premiery tygodnia", "This week's launches")}
            </h2>
            {weekly.items.slice(0, 3).map((r) => (
              <Link key={r.id} className="m14-row" href={"/launches/" + r.slug}>
                {r.logoId ? (
                  <img
                    className="size-10 rounded-lg object-cover"
                    alt=""
                    src={"/api/launches/images/" + r.logoId}
                  />
                ) : (
                  <i>{r.title.slice(0, 2)}</i>
                )}
                <strong>
                  {r.title}
                  <small>{r.tagline}</small>
                </strong>
                <span className="text-xs">{r.voteCount} ↑</span>
              </Link>
            ))}
            {!weekly.items.length && (
              <Link className="m14-row" href="/launches">
                {t("Zobacz premiery", "View launches")} →
              </Link>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
