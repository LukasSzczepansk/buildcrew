import { FlagTriangleRight, Rocket, Sparkles, Users2 } from "lucide-react";
import { Monogram, tone } from "@/components/blocks";
import { cn } from "@/lib/utils";

export function ActivityVisual({
  title,
  label,
  kind = "project",
  className,
  compact = false,
}: {
  title: string;
  label?: string | null;
  kind?: "project" | "people" | "launch" | "milestone";
  className?: string;
  compact?: boolean;
}) {
  const Icon = kind === "people" ? Users2 : kind === "launch" ? Rocket : kind === "milestone" ? FlagTriangleRight : Sparkles;

  if (compact) return <Monogram name={title} className={cn("h-12 w-12 text-[22px]", className)} />;

  return (
    <div className={cn(`bc-c${tone(title)}`, "relative flex h-full min-h-[150px] flex-col justify-between overflow-hidden rounded-[var(--bc-radius-lg)] rounded-br-[56px] p-4 sm:p-5", className)}>
      <div className="flex items-center justify-between gap-3 text-[13px] font-medium">
        <span>{label || "Buildcreww"}</span>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="bc-truncate-2 max-w-[90%] font-[family-name:var(--bc-font-display)] text-[28px] font-bold leading-[1.05] sm:text-[38px]">{title}</p>
    </div>
  );
}
