"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus,Compass,Bookmark,ClipboardCheck,Bell, FolderKanban, HelpCircle, LayoutDashboard, MessageCircle, MoreHorizontal, Newspaper, Rocket, Trophy, User, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCopy } from "@/components/i18n/locale-provider";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function MobileNav({ unreadMessages = 0 }: { unreadMessages?: number }) {
  const pathname = usePathname();
  const copy = useCopy();
  const navItems = [
    { href: "/dashboard", label: copy("Start", "Home"), icon: LayoutDashboard },
    { href: "/projects", label: copy("Projekty", "Projects"), icon: FolderKanban },
    { href:"/projects/new", label:copy("Dodaj","Add"),icon:Plus },
    { href: "/builders", label: copy("Ludzie", "People"), icon: Users },
    { href: "/messages", label: copy("Wiadomości", "Messages"), icon: MessageCircle },
  ] as const;
  const moreItems = [
    {href:"/matches",label:copy("Dopasowania","Matches"),icon:Compass},
    {href:"/my-projects",label:copy("Moje projekty","My projects"),icon:FolderKanban},
    {href:"/saved",label:copy("Zapisane","Saved"),icon:Bookmark},
    {href:"/applications",label:copy("Moje zgłoszenia","Applications"),icon:FolderKanban},
    {href:"/testuj",label:copy("Wymiany","Exchanges"),icon:ClipboardCheck},
    { href: "/feed", label: copy("Społeczność", "Community"), icon: Newspaper },
    { href: "/launches", label: copy("Premiery", "Launches"), icon: Rocket },
    { href: "/cup", label: copy("Mistrzostwa", "Cup"), icon: Trophy },
    { href: "/notifications", label: copy("Powiadomienia", "Notifications"), icon: Bell },
    { href: "/profile", label: copy("Mój profil", "My profile"), icon: User },
    { href: "/help", label: copy("Pomoc", "Help"), icon: HelpCircle },
  ] as const;

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/") || (href === "/projects" && pathname.startsWith("/my-projects"));
  const moreActive = moreItems.some((item) => isActive(item.href));

  const itemClass = (active: boolean) =>
    cn(
      "relative flex min-h-12 min-w-0 flex-1 flex-col items-center gap-0.5 px-1 py-1 text-[11px] font-medium tracking-[-0.02em] transition-colors",
      active ? "text-[var(--bc-ink)]" : "text-[var(--bc-muted)] hover:text-[var(--bc-ink)]",
    );

  return (
    <nav
      aria-label={copy("Nawigacja główna", "Main navigation")}
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-[var(--bc-line)] bg-[var(--bc-surface)] px-1 pt-1.5 pb-[calc(0.4rem+env(safe-area-inset-bottom))] lg:hidden"
    >
      {navItems.map((item) => {
        const active = item.href==="/projects"&&pathname==="/projects/new"?false:isActive(item.href);
        const Icon = item.icon;
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={itemClass(active)}>
            <span className={cn("grid h-7 w-12 place-items-center rounded-full", (active || item.href === "/projects/new") && "bg-[var(--bc-accent)] text-[var(--bc-on)]")}><Icon className="h-5 w-5" strokeWidth={active ? 2.1 : 1.8} /></span>
            <span className="max-w-full truncate">{item.label}</span>
            {item.href === "/messages" && unreadMessages > 0 ? (
              <span className="absolute right-[24%] top-1 flex min-w-4 items-center justify-center rounded-full bg-[var(--bc-accent)] px-1 text-[12px] font-semibold text-neutral-950">
                {unreadMessages > 9 ? "9+" : unreadMessages}
              </span>
            ) : null}
          </Link>
        );
      })}
      <DropdownMenu>
        <DropdownMenuTrigger className="fixed top-5 right-4 z-50 flex h-9 w-9 items-center justify-center rounded-full border bg-[var(--bc-surface)] shadow-sm" aria-label={copy("Więcej", "More")}>

          <MoreHorizontal className="h-5 w-5" strokeWidth={moreActive ? 2 : 1.7} />

        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="bottom" className="max-h-[75dvh] overflow-auto min-w-[13rem]">
          {moreItems.map((item) => {
            const Icon = item.icon;
            return (
              <DropdownMenuItem key={item.href} asChild>
                <Link href={item.href} className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
}
