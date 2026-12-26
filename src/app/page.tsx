import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  UsersRound,
  Layers,
  MessagesSquare,
  Plus,
  Rocket,
  ChevronDown,
} from "lucide-react";
import { JsonLd } from "@/components/seo/json-ld";
import { AnalyticsEvent } from "@/components/analytics/analytics-event";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { CrewMap, Mark } from "@/components/landing/crew-map";
import { Openings } from "@/components/landing/openings";
import { paid, termsText, notice } from "@/lib/terms";
import s from "@/components/landing/home.module.css";
import { Avatar } from "@/components/ui/avatar";

import { getCurrentUser } from "@/lib/auth";
import { labelsFor } from "@/lib/constants-i18n";
import { opportunityStatusLabel } from "@/lib/opportunities";
import { getRequestLocale } from "@/lib/site-server";
import {
  localeCode,
  openGraphLocale,
  siteUrlForLocale,
} from "@/lib/site-config";
import { listPublicProjectsForLanding } from "@/server/data/projects";
import { listPublicBuildersForLanding } from "@/server/data/profiles";

const SEO = {
  pl: {
    title: "Buildcreww - znajdź programistę, designera lub zespół do projektu",
    description:
      "Znajdź programistów, designerów, marketerów i innych ludzi do wspólnego tworzenia projektów. Dodaj projekt lub dołącz do istniejącego zespołu.",
  },
  en: {
    title: "Buildcreww - professional network for people who build",
    description:
      "Find teammates, co-founders and collaborators, showcase what you build, grow your professional network and get discovered for new opportunities.",
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const seo = SEO[locale];
  const share = locale === "pl" ? {
    title: "Buildcreww – znajdź zespół do projektu",
    description: "Masz pomysł na aplikację, grę lub startup? Poznaj osoby, które chcą tworzyć razem z Tobą.",
    images: [{
      url: new URL("/share/buildcreww-team-v1.png", siteUrlForLocale(locale)).href,
      width: 1200,
      height: 630,
      type: "image/png",
      alt: "Buildcreww – znajdź ludzi do projektu. Frontend, design i marketing.",
    }],
  } : { title: seo.title, description: seo.description };
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: siteUrlForLocale(locale) },
    openGraph: {
      type: "website",
      locale: openGraphLocale(locale),
      siteName: "Buildcreww",
      ...share,
      url: siteUrlForLocale(locale),
    },
    twitter: {
      card: "summary_large_image",
      ...share,
    },
    robots: { index: true, follow: true },
  };
}

export default async function LandingPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.onboardingCompleted ? "/dashboard" : "/onboarding");

  const locale = await getRequestLocale();
  const en = locale === "en";
  const c = <T,>(pl: T, english: T): T => (en ? english : pl);
  const [featuredProjects, featuredBuilders] = await Promise.all([
    listPublicProjectsForLanding(32),
    listPublicBuildersForLanding(4),
  ]);
  const labels = labelsFor(locale);

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Buildcreww",
    url: siteUrlForLocale(locale),
    description: SEO[locale].description,
    inLanguage: localeCode(locale),
  };
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Buildcreww",
    url: siteUrlForLocale(locale),
    description: SEO[locale].description,
    logo: `${siteUrlForLocale(locale)}/icon.svg`,
  };

  const items = featuredProjects
    .filter((p) => !p.expired && p.openRoles.length)
    .map((p) => ({
      id: p.id,
      name: p.name,
      tagline: p.tagline,
      stage: labels.stages[p.stage],
      team: Math.max(p.members.length, 1),
      roles: p.openRoles.map((r) => {
        const m = r.terms?.mode ?? "flex";
        return {
          id: r.id,
          title: labels.roles[r.roleType],
          terms: termsText(r.terms, en),
          kind: paid(m)
            ? "paid"
            : m === "equity" || m === "share"
              ? "share"
              : m,
        };
      }),
    }));
  const steps = [
    {
      icon: Layers,
      title: c("Pokaż, co tworzysz", "Show your project"),
      text: c(
        "Opisz pomysł, pokaż pierwszą wersję i dodaj role. Dla każdej ustal czas i warunki współpracy.",
        "Share your idea or demo. Set the time commitment and terms for each open role.",
      ),
    },
    {
      icon: UsersRound,
      title: c("Znajdź swoją ekipę", "Meet your team"),
      text: c(
        "Porównaj umiejętności i dostępność. Zaproś konkretną osobę albo zgłoś się do zespołu.",
        "Compare skills and availability. Invite a teammate or apply for a role.",
      ),
    },
    {
      icon: MessagesSquare,
      title: c("Zacznijcie od rozmowy", "Start a conversation"),
      text: c(
        "Ustalcie pierwszy cel na czacie, rozdzielcie zadania i pokażcie efekt w Premierach.",
        "Agree on your first milestone in chat, split the tasks and share your launch.",
      ),
    },
  ];
  const faq = [
    [
      c(
        "Czy mogę dołączyć bez własnego pomysłu?",
        "Can I join without an idea?",
      ),
      c(
        "Tak. Wybierz otwartą rolę i wyślij zgłoszenie. Możesz też opublikować w profilu ogłoszenie o tym, czego szukasz.",
        "Yes. Apply for an open role or publish a short listing on your profile describing what you want to work on.",
      ),
    ],
    [
      c("Czy znajdę tutaj płatne projekty?", "Are there paid projects?"),
      c(
        "Zespoły mogą podać stawkę godzinową, miesięczną lub kwotę za zadanie. Udziały i podział przychodów oznaczamy osobno. ",
        "Teams can list an hourly rate, monthly pay or a fixed fee. Equity and revenue shares have separate labels. ",
      ) + notice(en),
    ],
    [
      c("Jak działa dopasowanie?", "How does matching work?"),
      c(
        "Porównujemy Twój profil z każdą otwartą rolą osobno. Liczą się m.in. umiejętności, dostępność i preferowane wynagrodzenie.",
        "We compare your profile with each opening separately, including your skills, availability and compensation preferences.",
      ),
    ],
  ];
  return (
    <div className={s.root}>
      <JsonLd data={[websiteJsonLd, organizationJsonLd]} />
      <AnalyticsEvent
        name="landing_view"
        params={{ locale, market: "poland_first" }}
      />
      <header className={s.header}>
        <div className={s.wrap}>
          <Link href="/" className={s.brand}>
            <span>
              <Mark />
            </span>
            Buildcreww
          </Link>
          <nav>
            <a href="#live">{c("Projekty", "Projects")}</a>
            <a href="#how-it-works">{c("Jak to działa", "How it works")}</a>
            <Link href="/launches">{c("Premiery", "Launches")}</Link>
            <a href="#faq">FAQ</a>
          </nav>
          <div className={s.actions}>
            <LanguageSwitcher compact />
            <Link href="/login">{c("Zaloguj się", "Log in")}</Link>
            <Link href="/signup" className={s.dark}>
              {c("Dołącz", "Join")} <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </header>
      <main>
        <section className={s.hero}>
          <div className={s.wrap}>
            <div className={s.copy}>
              <div className={s.eyebrow}>
                <i />
                {c("Społeczność twórców", "Creator community")}
              </div>
              <h1>
                {c("Znajdź ludzi do", "Find people for")}
                <br />
                {c("swojego ", "your next ")}
                <span>
                  {c("projektu.", "project.")}
                  <svg
                    viewBox="0 0 300 25"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 19Q112 -6 296 12Q161 8 20 24Z"
                      fill="currentColor"
                    />
                  </svg>
                </span>
              </h1>
              <p>
                {c(
                  "Zbierz zespół do swojego pomysłu lub dołącz do projektu, w którym przydadzą się Twoje umiejętności. Po godzinach albo za wynagrodzeniem.",
                  "Build a team for your idea or join a project that needs your skills. Choose a side project or a paid role.",
                )}
              </p>
              <div className={s.buttons}>
                <a className={s.lime} href="#live">
                  {c("Znajdź projekt", "Find a project")}
                  <ArrowRight size={18} />
                </a>
                <Link className={s.light} href="/signup?next=/projects/new">
                  <Plus size={18} />
                  {c("Dodaj projekt", "Post a project")}
                </Link>
              </div>
            </div>
            <CrewMap />
          </div>
        </section>
        <section className={s.wrap} id="live">
          <div className={s.title}>
            <h2>{c("Zespoły szukają ludzi", "Teams looking for help")}</h2>
            <Link href="/explore/projects">
              {c("Wszystkie projekty", "All projects")}
              <ArrowRight size={16} />
            </Link>
          </div>
          <Openings en={en} items={items} />
          {featuredBuilders.length > 0 && (
            <>
              <h2 className={s.peopleTitle}>
                {c("Poznaj twórców", "Meet the makers")}
              </h2>
              <div className={s.people}>
                {featuredBuilders.map((b) => (
                  <Link
                    key={b.userId}
                    href={"/u/" + encodeURIComponent(b.username)}
                  >
                    <Avatar username={b.username} size="md" />
                    <div>
                      <strong>{b.username}</strong>
                      <p>
                        {b.role
                          ? labels.roles[b.role]
                          : opportunityStatusLabel(b.lookingFor, locale) ||
                            c("Twórca", "Creator")}
                      </p>
                    </div>
                    <ArrowUpRight size={15} />
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>
        <section id="how-it-works" className={s.guide}>
          <div className={s.wrap}>
            <h2>{c("Jak to działa?", "How does it work?")}</h2>
            <div className={s.steps}>
              {steps.map(({ icon: Icon, title, text }, i) => (
                <article key={title}>
                  <div>
                    <Icon size={24} />
                  </div>
                  <small>0{i + 1}</small>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
            <Link className={s.launch} href="/launches">
              <Rocket size={21} />
              {c("Zobacz, co stworzyły zespoły", "Explore community launches")}
              <ArrowRight size={18} />
            </Link>
          </div>
        </section>
        <section id="faq" className={s.wrap}>
          <div className={s.faq}>
            <h2>{c("Częste pytania", "Common questions")}</h2>
            <div>
              {faq.map(([q, a]) => (
                <details key={q}>
                  <summary>
                    {q}
                    <ChevronDown size={18} />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <div className={s.cta}>
          <div className={s.wrap}>
            <h2>
              {c(
                "Kogo brakuje w Twojej ekipie?",
                "Who’s missing from your team?",
              )}
            </h2>
            <Link href="/signup" className={s.dark}>
              {c("Załóż darmowe konto", "Create a free account")}{" "}
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </main>
      <footer className="border-t border-[var(--bc-line)]">
        <div className="mx-auto flex max-w-[1240px] flex-col justify-between gap-4 px-5 py-7 text-[12px] text-[var(--bc-faint)] sm:flex-row sm:items-center sm:px-8 lg:px-10">
          <p>© {new Date().getFullYear()} Buildcreww</p>
          <div className="flex flex-wrap items-center gap-5">
            <LanguageSwitcher compact />
            <Link href="/explore/projects" className="hover:underline">
              {c("Projekty", "Projects")}
            </Link>
            <Link href="/znajdz-ludzi-do-projektu" className="hover:underline">
              {c("Znajdź ludzi do projektu", "Find people for a project")}
            </Link>
            <Link href="/znajdz-programiste" className="hover:underline">
              {c("Znajdź programistę", "Find a developer")}
            </Link>
            {!en && <>
              <Link href="/generator-ogloszenia" className="hover:underline">Generator ogłoszenia</Link>
              <Link href="/poradniki" className="hover:underline">Poradniki</Link>
            </>}
            <Link href="/o-nas" className="hover:underline">
              {c("O Buildcreww", "About")}
            </Link>
            <Link href="/terms" className="hover:underline">
              {c("Regulamin", "Terms")}
            </Link>
            <Link href="/privacy" className="hover:underline">
              {c("Prywatność", "Privacy")}
            </Link>
            <Link href="/login" className="hover:underline">
              {c("Zaloguj się", "Log in")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
