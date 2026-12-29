import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import { FilterBar } from "@/components/filters/filter-bar";
import {Tile,savedIds,gallery} from "@/components/crew/cards";
import {paid,names,modes} from "@/lib/terms";
import { INTEREST_OPTIONS, ALL_SKILLS } from "@/lib/constants";
import { labelsFor } from "@/lib/constants-i18n";
import { internationalLabels, COUNTRY_OPTIONS, PROJECT_MARKET_SCOPE_OPTIONS, PROJECT_NEED_OPTIONS } from "@/lib/international";
import { countryLabel } from "@/lib/countries";
import { getCurrentUser } from "@/lib/auth";
import { getRequestLocale } from "@/lib/site-server";
import { computeProjectMatch } from "@/lib/project-matching";
import { getProfileByUserId } from "@/server/data/profiles";
import { listProjects } from "@/server/data/projects";
import type { Level, ProjectMarketScope, ProjectNeed, RoleType, Stage } from "@/db/schema";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return { title: locale === "en" ? "Projects - BuildCrew" : "Projekty - BuildCrew" };
}

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const locale = await getRequestLocale();
  const en = locale === "en";
  const labels = labelsFor(locale);
  const intl = internationalLabels(locale);
  const params = await searchParams;

  const [myProfile, projects] = await Promise.all([
    getProfileByUserId(user.id),
    listProjects({
      role: params.role as RoleType | undefined,
      technology: params.technology,
      level: params.level as Level | undefined,
      interest: params.interest,

      stage: params.stage as Stage | undefined,
      marketScope: params.market as ProjectMarketScope | undefined,
      need: params.need as ProjectNeed | undefined,
      country: params.country,
      search: params.q,
    }, user.id),
  ]);
  if (!myProfile) redirect("/onboarding");

  const grid=params.view!=="list"
  const [saved,images]=await Promise.all([savedIds(user.id),gallery(projects.map(p=>p.id))])
  function href(k:string,v:string){const q=new URLSearchParams(params as Record<string,string>);if(v)q.set(k,v);else q.delete(k);return "/projects?"+q.toString()}
  const ranked = projects
    .filter(p=>(!params.language||params.language===p.projectLanguage)&&(!params.size||(params.size==="small"?p.members.length<=3:p.members.length>3))&&(!params.startup||p.character.includes("STARTUP")))
    .map(p=>({...p,openRoles:p.openRoles.filter(r=>(!params.role||params.role===r.roleType)&&(!params.level||params.level===r.preferredLevel)&&(!params.commitment||params.commitment===(r.terms?.hours||p.commitment))&&(!params.pay||(params.pay==="paid"?paid(r.terms?.mode||""):params.pay===(r.terms?.mode||"flex")))&&(!params.min||(r.terms&&paid(r.terms.mode)&&Math.max(r.terms.min,r.terms.max)>=Number(params.min))))}))
    .filter(p=>p.openRoles.length)
    .map((project) => {
      const match = computeProjectMatch({preferences:myProfile.preferences,
        role: myProfile.role,
        level: myProfile.level,
        weeklyHours: myProfile.weeklyHours,
        skills: myProfile.skills,
        interests: myProfile.interests,
        languages: myProfile.languages,
        country: myProfile.country,
        workModePreference: myProfile.workModePreference,
      }, {
        commitment: project.commitment,
        interests: project.interests,
        technologies: project.technologies,
        collaborationMode: project.collaborationMode,
        projectLanguage: project.projectLanguage,
        country: project.country,
        marketScope: project.marketScope,
        openRoles: project.openRoles,
      }, locale);
      return { project, ...match };
    })
    .sort((a, b) => params.sort==="new"?b.project.createdAt.getTime()-a.project.createdAt.getTime():b.score - a.score || new Date(b.project.updatedAt).getTime() - new Date(a.project.updatedAt).getTime());

  const stageLinks: Array<{ label: string; stage?: Stage }> = [
    { label: en ? "For you" : "Dla Ciebie" },
    { label: en ? "Ideas" : "Pomysły", stage: "IDEA" },
    { label: en ? "Planning" : "Planowanie", stage: "DESIGN" },
    { label: en ? "Building" : "Budowanie", stage: "BUILDING" },
    { label: en ? "Testing" : "Testowanie", stage: "TESTING" },
    { label: en ? "Launched" : "Uruchomione", stage: "LAUNCHED" },
  ];

  return (
    <div>
      <Topbar
        title={en ? "Projects" : "Projekty"}
        subtitle={en ? "Discover projects, ideas and teams looking for people with your skills." : "Odkrywaj projekty, pomysły i zespoły szukające osób z Twoimi umiejętnościami."}
      />

      <div className="flex flex-col gap-3 border-b border-[var(--bc-line)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto whitespace-nowrap text-[13px] font-medium sm:flex-wrap">
          {stageLinks.map((item) => {
            const active = item.stage ? params.stage === item.stage : !params.stage;
            const stageHref=href("stage",item.stage||"");
            return <Link key={item.label} href={stageHref} className={`rounded-[var(--bc-radius-sm)] px-3 py-2 transition-colors ${active ? "bg-[var(--bc-accent-soft)] text-[var(--bc-ink)]" : "text-[var(--bc-muted)] hover:bg-[var(--bc-surface-subtle)] hover:text-[var(--bc-ink)]"}`}>{item.label}</Link>;
          })}
        </div>
        <div className="hidden gap-2 sm:flex">
          <Button asChild variant="outline" size="sm"><Link href="/my-projects">{en ? "My projects" : "Moje projekty"}</Link></Button>
          <Button asChild size="sm"><Link href="/projects/new">{en ? "Create project" : "Dodaj projekt"}</Link></Button>
        </div>
      </div>

      <div className="crew-filter mt-4"><input className="peer sr-only" type="checkbox" id="toggleFilters"/><label htmlFor="toggleFilters" className="crew-alt peer-focus-visible:ring">{en?"Search and filters":"Wyszukiwanie i filtry"} · {ranked.length}</label><div className="hidden peer-checked:block sm:block"><FilterBar
          showSearch
          searchPlaceholder={en ? "Search projects, roles or technologies" : "Szukaj projektów, ról lub technologii"}
          filters={[
            {key:"pay",label:en?"Compensation":"Wynagrodzenie",options:[{value:"paid",label:en?"Paid":"Płatne"},...modes.map((value,i)=>({value,label:names(en)[i]}))]},
            { key: "role", label: en ? "Roles" : "Role", options: Object.entries(labels.roles).map(([value, label]) => ({ value, label })) },
            { key: "technology", label: en ? "Technology" : "Technologia", options: ALL_SKILLS.map((s) => ({ value: s, label: s })) },
            {key:"min",label:en?"Minimum":"Minimum",options:["50","100","500","1000","2500","5000"].map(value=>({value,label:value+" PLN"}))},
            {key:"language",label:en?"Language":"Język",options:["PL","EN","MULTI"].map(value=>({value,label:value}))},
            {key:"size",label:en?"Team":"Zespół",options:[{value:"small",label:"1-3"},{value:"big",label:"4+"}]},
            { key: "market", label: en ? "Reach" : "Zasięg", options: PROJECT_MARKET_SCOPE_OPTIONS.map((value) => ({ value, label: intl.marketScope[value] })) },
            { key: "need", label: en ? "Needs" : "Potrzebuje", options: PROJECT_NEED_OPTIONS.map((value) => ({ value, label: intl.needs[value] })) },
            { key: "country", label: en ? "Country" : "Kraj", options: COUNTRY_OPTIONS.map((country) => ({ value: country, label: countryLabel(country) })) },
            { key: "level", label: en ? "Level" : "Poziom", options: Object.entries(labels.levels).map(([value, label]) => ({ value, label })) },
            { key: "interest", label: en ? "Area" : "Obszar", options: INTEREST_OPTIONS.map((i) => ({ value: i, label: i })) },
            { key: "commitment", label: en ? "Time" : "Czas", options: Object.entries(labels.commitments).map(([value, label]) => ({ value, label })) },
          ]}
        />
      </div></div>
      <div className="crew-tabs mt-3"><Link className={grid?"crew-btn":"crew-alt"} href={href("view","grid")}>{en?"Grid":"Kafelki"}</Link><Link className={!grid?"crew-btn":"crew-alt"} href={href("view","list")}>{en?"List":"Lista"}</Link><Link className="crew-alt" href={href("sort",params.sort?"":"new")}>{params.sort?(en?"Best fit":"Dopasowanie"):(en?"Newest":"Najnowsze")}</Link><Link href="/projects">{en?"Reset":"Wyczyść"}</Link></div>
      {ranked.length === 0 ? (
        <div className="mt-6 border-y border-[var(--bc-line)] py-7">
          <h2 className="text-[16px] font-semibold">{en ? "No project matches these filters yet" : "Żaden projekt nie pasuje jeszcze do tych filtrów"}</h2>
          <p className="mt-1 max-w-[620px] text-sm leading-5 text-[var(--bc-muted)]">
            {en ? "Try broader filters or meet people who are open to building something new." : "Poszerz filtry albo poznaj osoby otwarte na zbudowanie czegoś nowego."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/builders" className="inline-flex h-9 items-center rounded-[var(--bc-radius-sm)] bg-[var(--bc-accent)] px-3.5 text-sm font-medium text-[#111]">{en ? "Find people" : "Znajdź ludzi"}</Link>
            <Link href="/projects/new" className="inline-flex h-9 items-center rounded-[var(--bc-radius-sm)] border border-[var(--bc-line-strong)] px-3.5 text-sm font-medium">{en ? "Start a project" : "Dodaj projekt"}</Link>
          </div>
        </div>
      ) : (
        <section className="mt-4">
          <div className="mb-3 hidden sm:flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[18px] font-semibold tracking-[-0.015em]">{params.sort||params.stage ? (en ? "Matching projects" : "Pasujące projekty") : (en ? "Recommended for you" : "Polecane dla Ciebie")}</h2>
              <p className="mt-0.5 text-[12px] text-[var(--bc-faint)]">{params.sort==="new"?(en?"Newest first":"Od najnowszych"):en ? "Best matches appear first." : "Najlepsze dopasowania są wyżej."}</p>
            </div>
            <span className="text-[13px] tabular-nums text-[var(--bc-faint)]">
              {ranked.length} {en ? (ranked.length === 1 ? "project" : "projects") : (ranked.length === 1 ? "projekt" : "projekty")}
            </span>
          </div>
          <div className={grid?"crew-grid":"grid gap-3"}>{ranked.map(({project,score,reasons,roleId})=><Tile key={project.id} p={project} en={en} grid={grid} cover={images.find(i=>i.project===project.id)?.id} saved={saved.has(project.id)} score={score} reasons={reasons} roleId={roleId}/>)}</div>
        </section>
      )}
    </div>
  );
}
