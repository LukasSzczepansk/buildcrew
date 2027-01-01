"use client";
import { Brand } from "@/components/brand";

import styles from "./sidebar.module.css";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import { Plus,Bookmark,Compass,ClipboardCheck,Files,Inbox,CircleHelp, FolderKanban, LayoutDashboard, LogOut, MessageCircle, Newspaper, Rocket, Trophy, ShieldCheck, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { UserRoleBadge } from "@/components/ui/user-role-badge";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useCopy } from "@/components/i18n/locale-provider";
import { logoutAction } from "@/server/actions/auth";

export function Sidebar({ username, avatarEmoji, admin = false, founder = false, unreadMessages = 0 }: { username: string; avatarEmoji: string; admin?: boolean; founder?: boolean; unreadMessages?: number }) {
  const pathname = usePathname();
  const copy = useCopy();

  const primaryItems = [
    { href: "/dashboard", label: copy("Start", "Home"), icon: LayoutDashboard },
    { href: "/builders", label: copy("Ludzie", "People"), icon: Users },
    { href: "/projects", label: copy("Projekty", "Projects"), icon: FolderKanban },
    { href:"/matches",label:copy("Dopasowania","Matches"),icon:Compass },
    { href: "/launches", label: copy("Premiery", "Launches"), icon: Rocket },
    { href: "/cup", label: copy("Mistrzostwa", "Cup"), icon: Trophy },
    { href: "/feed", label: copy("Aktualności", "Feed"), icon: Newspaper },
    { href:"/testuj",label:copy("Wymiany","Exchanges"),icon:ClipboardCheck },
    { href:"/my-projects",label:copy("Moje projekty","My projects"),icon:Files },
    { href:"/applications",label:copy("Moje zgłoszenia","My applications"),icon:Inbox },
    { href:"/saved",label:copy("Zapisane","Saved"),icon:Bookmark },
    { href: "/messages", label: copy("Wiadomości", "Messages"), icon: MessageCircle },
  ] as const;

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(href + "/");
  }

  return (
    <aside className={cn(styles.panel, "dark bc-bottle sticky top-0 hidden h-dvh w-[236px] shrink-0 px-3.5 py-4 lg:flex lg:flex-col xl:w-[248px] [@media(max-height:720px)]:py-3")}>
      <Brand href="/dashboard" className="mb-5 px-1.5 [@media(max-height:720px)]:mb-3.5" />

      <Link className="crew-btn mb-4 shrink-0" href="/projects/new"><Plus size={16}/>{copy("Utwórz projekt","Create project")}</Link>
      <p className="bc-kicker mb-2 px-3">{copy("Odkrywaj","Discover")}</p>
      <nav className={styles.links}>
        {primaryItems.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Fragment key={item.href}>{(item.href==="/launches"||item.href==="/my-projects")&&<p className="bc-kicker px-3 pt-4 pb-1">{item.href==="/launches"?copy("Społeczność","Community"):copy("Moja przestrzeń","My space")}</p>}
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex min-h-9 items-center gap-2.5 rounded-[var(--bc-radius)] px-3 text-sm font-medium transition-colors [@media(max-height:720px)]:min-h-9",
                active ? "bg-[var(--bc-lime)] font-semibold text-[var(--bc-on)]" : "text-[var(--bc-muted)] hover:bg-[var(--bc-surface-subtle)] hover:text-[var(--bc-ink)]",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
              <span className="min-w-0 flex-1">{item.label}</span>
              {item.href === "/messages" && unreadMessages > 0 ? <span className="min-w-5 rounded-full bg-[var(--bc-apricot)] px-1.5 py-0.5 text-center text-[12px] font-semibold text-[#5a2606]">{unreadMessages > 99 ? "99+" : unreadMessages}</span> : null}
            </Link></Fragment>
          );
        })}
      </nav>

      <div className={styles.tools}>
        <div className="mb-2 flex items-center justify-between gap-2 px-2">
          <span className="text-[12px] text-[var(--bc-faint)]">{copy("Język", "Language")}</span>
          <LanguageSwitcher compact />
        </div>
        <Link href="/help" className="flex min-h-9 items-center gap-2.5 rounded-[var(--bc-radius)] px-3 text-[13px] text-[var(--bc-muted)] transition-colors hover:bg-[var(--bc-surface)] hover:text-[var(--bc-ink)] [@media(max-height:720px)]:min-h-8">
          <CircleHelp className="h-3.5 w-3.5" /> {copy("Pomoc", "Help")}
        </Link>
        {admin ? (
          <Link
            href="/admin"
            className={cn(
              "mt-1 flex min-h-9 items-center gap-2.5 rounded-[var(--bc-radius)] px-3 text-[13px] font-medium transition-colors [@media(max-height:720px)]:min-h-8",
              pathname.startsWith("/admin") ? "bg-[var(--bc-lime)] font-semibold text-[var(--bc-on)]" : "text-[var(--bc-muted)] hover:bg-[var(--bc-surface)] hover:text-[var(--bc-ink)]",
            )}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
            <span className="min-w-0 truncate">{copy("Panel admina", "Admin panel")}</span>
          </Link>
        ) : null}
      </div>

      

      <div className={styles.account}>
        <Link href="/profile" className="flex items-center gap-2.5 rounded-[var(--bc-radius)] px-2 py-2 transition-colors hover:bg-[var(--bc-surface)]">
          <Avatar username={username} seed={avatarEmoji || username} size="sm" className={cn("h-9 w-9 shrink-0 text-[13px]", founder && "ring-2 ring-[#c0f55d] ring-offset-2 ring-offset-[var(--bc-surface-subtle)]")} />
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-1.5">
              <p className="truncate text-sm font-medium text-[var(--bc-ink)]">{username}</p>
              {founder ? <UserRoleBadge founder compact /> : admin ? <UserRoleBadge systemRole="ADMIN" compact /> : null}
            </div>
            <p className="truncate text-[12px] text-[var(--bc-faint)]">{copy("Profil i ustawienia", "Profile & settings")}</p>
          </div>
        </Link>
        <form action={logoutAction}>
          <Button aria-label={copy("Wyloguj się","Log out")} title={copy("Wyloguj się","Log out")} type="submit" variant="ghost" size="sm" className="mt-0.5 h-8 w-full justify-start gap-2 px-2 text-[12px] text-[var(--bc-muted)] hover:text-[var(--bc-danger)]">
            <LogOut className="h-3.5 w-3.5 shrink-0" /><span>{copy("Wyloguj się", "Log out")}</span>
          </Button>
        </form>
      </div>
    </aside>
  );
}
