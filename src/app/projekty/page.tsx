import { Monogram, Seats } from "@/components/blocks";
import { Brand } from "@/components/brand";
import { AnalyticsEvent } from "@/components/analytics/analytics-event";
import { roleTypeEnum } from "@/db/schema";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { JsonLd } from "@/components/seo/json-ld";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { Button } from "@/components/ui/button";
import { TechnologyStack } from "@/components/ui/technology-badge";
import { LegalFooter } from "@/components/layout/legal-footer";
import { labelsFor } from "@/lib/constants-i18n";
import { getRequestLocale } from "@/lib/site-server";
import { localeCode, openGraphLocale, siteUrlForLocale } from "@/lib/site-config";
import { listProjects } from "@/server/data/projects";

const COPY = {
  pl: {
    title: "Projekty IT do portfolio – dołącz do zespołu | Buildcreww",
    description: "Szukasz projektu do portfolio? Sprawdź, które zespoły szukają programistów, projektantów UX/UI i osób od marketingu. Zobacz technologie i wolne role.",
    login: "Zaloguj się", signup: "Utwórz konto", eyebrow: "Publiczne projekty Buildcreww", heading: "Projekty z wolnymi miejscami w zespole",
    intro: "Zobacz, co społeczność buduje teraz. Każdy projekt pokazuje etap, technologie i role, których zespół nadal potrzebuje.",
    roles: "Szukamy", complete: "Ekipa kompletna", see: "Zobacz projekt", none: "Nie ma jeszcze publicznych projektów. Pojawią się tutaj automatycznie po publikacji.",
    noFit: "Nie widzisz jeszcze projektu dla siebie?", noFitBody: "Utwórz profil, pokaż czego szukasz i poznaj ludzi, z którymi możesz rozpocząć własny projekt.", profile: "Utwórz profil",
  },
  en: {
    title: "Projects to join and build together | Buildcreww",
    description: "Browse public projects built by the Buildcreww community. See the stack, stage and open roles, then join a team.",
    login: "Log in", signup: "Create account", eyebrow: "Public Buildcreww projects", heading: "Projects worth building together.",
    intro: "See what the community is building right now. Every project shows its stage, stack and the roles the team still needs.",
    roles: "Open roles", complete: "Team complete", see: "See project", none: "There are no public projects yet. Published projects will appear here automatically.",
    noFit: "Nothing fits yet?", noFitBody: "Create a profile, show what you're looking for and meet people you could start a project with.", profile: "Create profile",
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const copy = COPY[locale];
  const canonicalPath = "/explore/projects";
  return {
    title: copy.title,
    description: copy.description,
    alternates: { canonical: `${siteUrlForLocale(locale)}${canonicalPath}` },
    openGraph: { type: "website", locale: openGraphLocale(locale), siteName: "Buildcreww", title: copy.title, description: copy.description, url: `${siteUrlForLocale(locale)}${canonicalPath}` },
    twitter: { card: "summary_large_image", title: copy.title, description: copy.description },
    robots: { index: true, follow: true },
  };
}

export default async function PublicProjectsPage({ searchParams }: { searchParams: Promise<{ role?: string | string[] }> }) {
  const { role } = await searchParams;
  const selected = roleTypeEnum.find(r => r === role);
  const [all, locale] = await Promise.all([listProjects(), getRequestLocale()]);
  const copy = COPY[locale];
  const labels = labelsFor(locale);
  const pl = locale === "pl";
  const projects = selected ? all.filter(p => p.openRoles.some(r => r.roleType === selected)) : all;
  const canonicalPath = "/explore/projects";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: copy.title,
    description: copy.description,
    url: `${siteUrlForLocale(locale)}${canonicalPath}`,
    inLanguage: localeCode(locale),
    isPartOf: { "@type": "WebSite", name: "Buildcreww", url: siteUrlForLocale(locale) },
  };

  return (
    <div className="min-h-screen bg-[var(--bc-canvas)] text-[var(--bc-ink)]">
      <JsonLd data={jsonLd} />
      <header className="border-b border-[var(--bc-line)]">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-5 sm:px-8 lg:px-10">
          <Brand compact />
          <div className="flex items-center gap-2"><LanguageSwitcher compact /><Button asChild variant="ghost" size="sm"><Link href="/login">{copy.login}</Link></Button><Button asChild size="sm"><Link href="/signup">{copy.signup}</Link></Button></div>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
        <div className="max-w-3xl"><h1 className=" text-[36px] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[52px]">{copy.heading}</h1><p className="mt-4 max-w-2xl text-[15px] leading-7 text-[var(--bc-muted)]">{copy.intro}</p></div>

        <nav className="mt-6 flex flex-wrap gap-2" aria-label={pl ? "Wybierz rolę" : "Choose a role"}>
          {[undefined, ...roleTypeEnum].map(r => (
            <Link key={r ?? "all"} scroll={false} prefetch={false}
              href={r ? "/explore/projects?role=" + r : "/explore/projects"}
              aria-current={r === selected ? "page" : undefined}
              className={"rounded-full border px-4 py-2 text-sm font-medium " + (r === selected ? "border-transparent bg-[var(--bc-bottle)] text-white dark:bg-[var(--bc-lime)] dark:text-[var(--bc-on)]" : "border-[var(--bc-line)] hover:underline")}>
              {r ? labels.roles[r] : pl ? "Wszystkie" : "All"}
            </Link>
          ))}
        </nav>
        <AnalyticsEvent key={selected || "all"} name="public_projects_view" params={{ role: selected || "all", results: projects.length }} />
        {selected && <p className="mt-4 text-sm text-[var(--bc-muted)]">{pl ? "Zapisz ten link w zakładkach, żeby wrócić do aktualnych ofert dla tej roli." : "Bookmark this link to see new openings for this role."}</p>}
        <div className="mt-6 border-t border-[var(--bc-line-strong)]">
          {projects.length ? projects.map((project) => {
            const roles = project.openRoles.map((role) => labels.roles[role.roleType]);
            return <article key={project.id} className="grid gap-4 border-b border-[var(--bc-line)] py-6 lg:grid-cols-[minmax(0,1fr)_280px_150px] lg:items-center">
              <div className="flex min-w-0 gap-4"><Monogram name={project.name} className="h-14 w-14 text-[26px]" /><div className="min-w-0"><div className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><h2 className="text-[19px] font-semibold tracking-[-0.02em]"><Link href={`/p/${project.id}`} className="hover:underline">{project.name}</Link></h2><span className="text-[12px] text-[var(--bc-faint)]">{labels.stages[project.stage]}</span></div><p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--bc-muted)]">{project.tagline}</p>{project.technologies.length ? <TechnologyStack items={project.technologies} max={5} compact className="mt-3" /> : null}</div></div>
              <div className="text-[13px] leading-5 text-[var(--bc-muted)] max-lg:pl-[72px]"><Seats taken={Math.max(project.members.length, 1)} open={roles.length} label={pl ? `W zespole: ${Math.max(project.members.length, 1)}, wolne role: ${roles.length}` : `In the team: ${Math.max(project.members.length, 1)}, open roles: ${roles.length}`} /><p className="mt-1 text-[14px] font-medium text-[var(--bc-ink)]">{roles.length ? roles.join(" · ") : copy.complete}</p></div>
              <div className="max-lg:pl-[72px] lg:text-right"><Link href={`/p/${project.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline">{copy.see} <ArrowRight className="h-3.5 w-3.5" /></Link></div>
            </article>;
          }) : <div className="border-b border-[var(--bc-line)] py-8 text-sm text-[var(--bc-muted)]">{selected ? <>{pl ? "Teraz nie ma ofert dla tej roli. " : "No openings for this role right now. "}<Link className="underline" href="/explore/projects">{pl ? "Zobacz wszystkie projekty" : "Browse all projects"}</Link></> : copy.none}</div>}
        </div>

        <div className="mt-12 rounded-[var(--bc-radius-lg)] rounded-br-[56px] bg-[var(--bc-accent-soft)] p-6 sm:p-8"><p className="text-[15px] font-semibold">{copy.noFit}</p><p className="mt-1 text-sm leading-6 text-[var(--bc-muted)]">{copy.noFitBody}</p><Button asChild className="mt-4" size="sm"><Link href="/signup">{copy.profile}</Link></Button></div>
        {pl && <p className="mt-8 text-sm">Szukasz ludzi do własnej ekipy? <Link href="/generator-ogloszenia" className="underline">Przygotuj ogłoszenie bez konta</Link></p>}
        <LegalFooter className="mt-14" />
      </main>
    </div>
  );
}
