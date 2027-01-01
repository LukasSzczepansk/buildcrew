import type { CollaborationType } from "@/db/schema";
import type { AppLocale } from "@/lib/site-config";
import { collaborationTypeCopy } from "@/lib/collaboration-types";
import { cn } from "@/lib/utils";

export function CollaborationTypeBadge({
  type,
  locale = "pl",
  compact = false,
  className,
}: {
  type: CollaborationType;
  locale?: AppLocale;
  compact?: boolean;
  className?: string;
}) {
  const copy = collaborationTypeCopy(type, locale);
  return (
    <span
      title={copy.description}
      data-collaboration-type={type}
      className={cn(
        "inline-flex items-center rounded-[var(--bc-radius-sm)] border border-[var(--bc-line-strong)] bg-[var(--bc-surface-subtle)] font-semibold text-[var(--bc-ink)]",
        compact ? "h-6 px-2 text-[12px]" : "min-h-7 px-2.5 py-1 text-[12px]",
        className,
      )}
    >
      {compact ? copy.shortLabel : copy.label}
    </span>
  );
}
