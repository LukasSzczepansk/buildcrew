import { Crown, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SystemRole } from "@/db/schema";

export function UserRoleBadge({
  systemRole,
  founder = false,
  compact = false,
  className,
}: {
  systemRole?: SystemRole | null;
  founder?: boolean;
  compact?: boolean;
  className?: string;
}) {
  if (founder) {
    return (
      <span
        title="Founder BuildCrew"
        className={cn(
          "inline-flex items-center gap-1 rounded-[6px] border border-[#93cc2b] bg-[#c0f55d] font-semibold   text-neutral-950",
          compact ? "h-5 px-1.5 text-[12px]" : "h-6 px-2 text-[12px]",
          className,
        )}
      >
        <Crown className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} strokeWidth={2} />
        Founder
      </span>
    );
  }

  if (systemRole === "ADMIN") {
    return (
      <span
        title="Administrator BuildCrew"
        className={cn(
          "inline-flex items-center gap-1 rounded-[6px] border border-[#0f3d2e] bg-[#0f3d2e] font-semibold   text-white dark:border-white dark:bg-white dark:text-neutral-950",
          compact ? "h-5 px-1.5 text-[12px]" : "h-6 px-2 text-[12px]",
          className,
        )}
      >
        <ShieldCheck className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} strokeWidth={2} />
        Admin
      </span>
    );
  }

  if (systemRole === "MODERATOR") {
    return (
      <span
        title="Moderator BuildCrew"
        className={cn(
          "inline-flex items-center gap-1 rounded-[6px] border border-[var(--bc-line-strong)] bg-[var(--bc-surface-subtle)] font-semibold   text-[var(--bc-muted)]",
          compact ? "h-5 px-1.5 text-[12px]" : "h-6 px-2 text-[12px]",
          className,
        )}
      >
        <ShieldCheck className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} strokeWidth={2} />
        Mod
      </span>
    );
  }

  return null;
}
