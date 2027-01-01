import type { Game } from "./engine";

/** The hero picture is the real bracket: a block fills in as soon as its winner is known. */
export function BracketArt({ games, size, colors }: { games: Game[]; size: number; colors: Record<number, number> }) {
  const slots = Math.min(size || 16, 16);
  const offset = Math.log2((size || 16) / slots);
  const W = 560,
    H = 300,
    rounds = Math.log2(slots);
  const fills = ["#c0f55d", "#c7b5ff", "#ffbd8b", "#a5dcf5"];
  const column = (r: number) => 14 + r * 62;
  const nodes: React.ReactNode[] = [],
    lines: React.ReactNode[] = [];
  for (let r = 0; r < rounds; r++) {
    const perSide = slots / 2 ** (r + 1);
    const players = games.filter((g) => g.round === r + 1 + offset).flatMap((g) => [g.a, g.b]);
    for (const side of [0, 1]) {
      for (let i = 0; i < perSide; i++) {
        const s = 22 + r * 5;
        const y = (H / perSide) * (i + 0.5);
        const x = side ? W - column(r) : column(r);
        const team = players[side * perSide + i];
        const filled = Boolean(team);
        const next = r + 1 < rounds;
        const nx = next ? (side ? W - column(r + 1) : column(r + 1)) : W / 2;
        const ny = next ? (H / (perSide / 2)) * (Math.floor(i / 2) + 0.5) : H / 2;
        lines.push(<path key={`l${r}-${side}-${i}`} d={`M${x} ${y}H${(x + nx) / 2}V${ny}H${nx}`} />);
        nodes.push(
          <rect
            key={`n${r}-${side}-${i}`}
            x={x - s / 2}
            y={y - s / 2}
            width={s}
            height={s}
            rx={6}
            fill={filled ? fills[(colors[team!] ?? 1) - 1] : "var(--bc-canvas)"}
            stroke={filled ? "none" : "var(--bc-line-strong)"}
            strokeDasharray="4 4"
            strokeWidth={1.5}
          />,
        );
      }
    }
  }
  const done = Boolean(games.at(-1)?.winner);
  return (
    <svg className="bracketArt" viewBox={`-6 -4 ${W + 12} ${H + 8}`} aria-hidden="true">
      <g fill="none" stroke="var(--bc-line-strong)" strokeWidth={1.5}>{lines}</g>
      {nodes}
      <g transform={`translate(${W / 2 - 32} ${H / 2 - 32})`}>
        <path d="M0 9Q0 0 9 0H55Q64 0 64 9V40Q64 64 40 64H9Q0 64 0 55Z" fill={done ? "#c0f55d" : "#ffd24a"} />
        <path transform="translate(18 17) scale(1.17)" d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z" fill="none" stroke="#0f3d2e" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
