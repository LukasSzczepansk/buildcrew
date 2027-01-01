import Link from "next/link";
import { cn } from "@/lib/utils";

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" fill="currentColor" className={className}>
      <path d="M5 10Q5 5 10 5H30V24Q30 30 24 30H5Z M34 5H59V14Q59 30 43 30H34Z M5 34H30V59H21Q5 59 5 43Z M34 34H59V54Q59 59 54 59H34Z" />
    </svg>
  );
}

/** The one and only logo lockup. Colours follow the surface it sits on. */
export function Brand({ href = "/", className, compact = false }: { href?: string | null; className?: string; compact?: boolean }) {
  const inner = (
    <>
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-[var(--bc-bottle)] text-[var(--bc-lime)] dark:bg-[var(--bc-lime)] dark:text-[var(--bc-bottle)]">
        <Mark className="w-[68%]" />
      </span>
      <span className={cn(compact && "sr-only sm:not-sr-only")}>Buildcreww</span>
    </>
  );
  const classes = cn("inline-flex shrink-0 items-center gap-2.5 font-[family-name:var(--bc-font-display)] text-[20px] font-bold tracking-[-0.015em] text-[var(--bc-ink)]", className);
  return href ? <Link href={href} className={classes}>{inner}</Link> : <span className={classes}>{inner}</span>;
}
