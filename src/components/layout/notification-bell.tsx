"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, Check } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useCopy, useLocale } from "@/components/i18n/locale-provider";
import { timeAgo } from "@/lib/utils";
import { markAllNotificationsRead, markNotificationRead } from "@/server/actions/notifications";

export type NotificationItem = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  isRead: boolean;
  createdAt: string;
};

export function NotificationBell({ notifications }: { notifications: NotificationItem[] }) {
  const locale = useLocale();
  const copy = useCopy();
  const [open, setOpen] = React.useState(false);
  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button className="relative flex h-10 w-10 items-center justify-center rounded-[var(--bc-radius)] border border-[var(--bc-line)] bg-[var(--bc-surface)] text-[var(--bc-muted)] transition-colors hover:bg-[var(--bc-surface-subtle)] hover:text-[var(--bc-ink)]" aria-label={copy("Powiadomienia", "Notifications")}>
          <Bell className="h-4.5 w-4.5" />
          {unread > 0 ? <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--bc-accent-ink)] px-1 text-[12px] font-semibold text-white">{unread > 99 ? "99+" : unread}</span> : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[360px] rounded-[var(--bc-radius)] border-[var(--bc-line)] bg-[var(--bc-surface)] p-0 shadow-[0_14px_36px_rgba(0,0,0,0.12)]">
        <div className="flex items-center justify-between border-b border-[var(--bc-line)] px-4 py-3.5">
          <p className="text-sm font-semibold">{copy("Powiadomienia", "Notifications")}</p>
          {unread > 0 ? (
            <Button variant="ghost" size="sm" className="h-auto px-0 text-[13px] text-[var(--bc-muted)] hover:bg-transparent hover:text-[var(--bc-ink)] hover:underline" onClick={async () => { await markAllNotificationsRead(); }}>
              {copy("Oznacz wszystkie", "Mark all as read")}
            </Button>
          ) : null}
        </div>
        <div className="max-h-96 overflow-y-auto">
          {notifications.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-[var(--bc-faint)]">{copy("Brak powiadomień. Wróć tu później.", "No notifications yet. Check back later.")}</p>
          ) : notifications.map((n) => (
            <Link
              key={n.id}
              href={n.link ?? "#"}
              onClick={async () => {
                setOpen(false);
                if (!n.isRead) await markNotificationRead(n.id);
              }}
              className={`flex items-start gap-3 border-b border-[var(--bc-line)] px-4 py-3 text-sm transition-colors last:border-0 hover:bg-[var(--bc-surface-subtle)] ${n.isRead ? "opacity-70" : ""}`}
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--bc-accent-soft)] text-[var(--bc-accent-ink)]">
                {n.isRead ? <Check className="h-3.5 w-3.5" /> : <span className="h-2 w-2 rounded-full bg-[var(--bc-accent-ink)]" />}
              </span>
              <span className="flex-1">
                <span className="block font-medium text-[var(--bc-ink)]">{n.title}</span>
                {n.body ? <span className="mt-0.5 block text-[var(--bc-muted)]">{n.body}</span> : null}
                <span className="mt-1 block text-[13px] text-[var(--bc-faint)]">{timeAgo(n.createdAt, locale)}</span>
              </span>
            </Link>
          ))}
        </div>
        <div className="border-t border-[var(--bc-line)] p-2.5">
          <Link href="/notifications" onClick={() => setOpen(false)} className="block rounded-[var(--bc-radius)] px-3 py-2 text-center text-[13px] font-medium text-[var(--bc-ink)] hover:bg-[var(--bc-surface-subtle)]">{copy("Zobacz wszystkie powiadomienia", "View all notifications")}</Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
