import { cn } from "@/lib/utils";

/** Stable 1-4 index, so a project keeps its colour and block shape everywhere. */
export function tone(value: string) {
  const hash = Array.from(value).reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  return ((hash >>> 13) % 4) + 1;
}

export function initialsOf(name: string) {
  const caps = name.replace(/[^\p{Lu}0-9]/gu, "");
  return caps.length >= 2 ? caps.slice(0, 2) : name.slice(0, 2);
}

export function Monogram({ name, letters = 1, className, color }: { name: string; letters?: 1 | 2; className?: string; color?: number }) {
  const t = color ?? tone(name);
  return (
    <span aria-hidden="true" className={cn(`bc-b${t} bc-c${t}`, "grid shrink-0 place-items-center font-[family-name:var(--bc-font-display)] font-bold", className)}>
      {letters === 1 ? name.slice(0, 1).toUpperCase() : initialsOf(name)}
    </span>
  );
}

/** Filled block = someone is in, dashed block = the team still needs someone. */
export function Seats({ taken, open, label }: { taken: number; open: number; label: string }) {
  const t = Math.min(taken, 5);
  const o = Math.min(open, 5);
  return (
    <span className="bc-seats" role="img" aria-label={label} title={label}>
      {Array.from({ length: t + o }, (_, i) => (
        <i key={i} className={cn(`bc-b${(i % 4) + 1}`, i >= t && "bc-free")} />
      ))}
    </span>
  );
}

export function ProjectCover({ name, members, roles }: { name: string; members: string[]; roles: string[] }) {
  const people = members.slice(0, roles.length ? Math.max(1, 4 - roles.length) : 4);
  const cells = [
    ...people.map((text) => ({ text, free: false })),
    ...roles.slice(0, 4 - people.length).map((text) => ({ text, free: true })),
  ];
  const n = cells.length;
  return (
    <span className="bc-cover" aria-hidden="true">
      <span className={`bc-c${tone(name)}`}>{initialsOf(name)}</span>
      {cells.map((cell, i) => (
        <span key={i} className={cn(cell.free ? "bc-free" : "bc-solid", (n <= 2 || (n === 3 && i === 0)) && "bc-wide", n === 1 && "bc-tall")}>
          <span className="truncate">{cell.text}</span>
        </span>
      ))}
    </span>
  );
}
