import { Brand } from "@/components/brand";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { getRequestLocale } from "@/lib/site-server";

export async function LaunchesHeader({ section = "launches" }: { section?: "launches" | "cup" }) {
  const [user, locale] = await Promise.all([getCurrentUser(), getRequestLocale()]);
  const en = locale === "en";
  const startHref = user ? "/dashboard" : "/";
  return (
    <header className="border-b border-[var(--bc-line)] bg-[var(--bc-surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Brand href={startHref} compact />
        <nav className="hidden min-w-0 items-center gap-5 text-[14px] text-[var(--bc-muted)] md:flex">
          <Link href={startHref} className="hover:text-[var(--bc-ink)]">{en ? "Home" : "Start"}</Link>
          <Link href={user ? "/builders" : "/#people"} className="hover:text-[var(--bc-ink)]">{en ? "People" : "Ludzie"}</Link>
          <Link href={user ? "/projects" : "/explore/projects"} className="hover:text-[var(--bc-ink)]">{en ? "Projects" : "Projekty"}</Link>
          <Link href="/launches" aria-current={section === "launches" ? "page" : undefined} className="hover:text-[var(--bc-ink)] aria-[current]:font-semibold aria-[current]:text-[var(--bc-ink)]">{en ? "Launches" : "Premiery"}</Link>
          <Link href="/cup" aria-current={section === "cup" ? "page" : undefined} className="hover:text-[var(--bc-ink)] aria-[current]:font-semibold aria-[current]:text-[var(--bc-ink)]">{en ? "Cup" : "Mistrzostwa"}</Link>
          <Link href={user ? "/feed" : "/login?next=/feed"} className="hover:text-[var(--bc-ink)]">{en ? "Community" : "Społeczność"}</Link>
          {user ? <Link href="/messages" className="hover:text-[var(--bc-ink)]">{en ? "Messages" : "Wiadomości"}</Link> : null}
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">
          <LanguageSwitcher compact className="hidden sm:inline-flex" />
          <ThemeToggle />
          {user ? <Button asChild size="sm"><Link href="/launches/new">{en ? "Show project" : "Pokaż projekt"}</Link></Button> : <><Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link href="/login?next=/launches">{en ? "Log in" : "Zaloguj się"}</Link></Button><Button asChild size="sm"><Link href="/signup">{en ? "Join" : "Dołącz"}</Link></Button></>}
        </div>
      </div>
      <nav className="mx-auto flex max-w-[1240px] gap-5 overflow-x-auto border-t border-[var(--bc-line)] px-4 py-2.5 text-[14px] font-medium text-[var(--bc-muted)] md:hidden">
        <Link href={startHref} className="shrink-0 hover:text-[var(--bc-ink)]">{en ? "Home" : "Start"}</Link>
        <Link href={user ? "/builders" : "/#people"} className="shrink-0 hover:text-[var(--bc-ink)]">{en ? "People" : "Ludzie"}</Link>
        <Link href={user ? "/projects" : "/explore/projects"} className="shrink-0 hover:text-[var(--bc-ink)]">{en ? "Projects" : "Projekty"}</Link>
        <Link href="/launches" aria-current={section === "launches" ? "page" : undefined} className="shrink-0 aria-[current]:font-semibold aria-[current]:text-[var(--bc-ink)]">{en ? "Launches" : "Premiery"}</Link>
        <Link href="/cup" aria-current={section === "cup" ? "page" : undefined} className="shrink-0 aria-[current]:font-semibold aria-[current]:text-[var(--bc-ink)]">{en ? "Cup" : "Mistrzostwa"}</Link>
        <Link href={user ? "/feed" : "/login?next=/feed"} className="shrink-0 hover:text-[var(--bc-ink)]">{en ? "Community" : "Społeczność"}</Link>
        {user ? <Link href="/messages" className="shrink-0 hover:text-[var(--bc-ink)]">{en ? "Messages" : "Wiadomości"}</Link> : null}
      </nav>
    </header>
  );
}
