export const fields = {
  code: ["Programowanie", "Development"],
  design: ["Grafika", "Design"],
  ux: ["UI/UX", "UI/UX"],
  test: ["Testowanie", "Testing"],
  video: ["Wideo", "Video"],
  text: ["Teksty", "Writing"],
  other: ["Inne", "Other"],
} as const;
export const stages = {
  open: ["Otwarte", "Open"],
  work: ["W realizacji", "In progress"],
  review: ["Do odbioru", "Review"],
  done: ["Ukończone", "Completed"],
  closed: ["Anulowane", "Cancelled"],
} as const;
export function label(
  map: Record<string, readonly string[]>,
  key: string,
  en: boolean,
) {
  return Object.hasOwn(map, key) ? map[key][en ? 1 : 0] : key;
}
export function duration(n: number, en: boolean) {
  return n < 60
    ? n + " min"
    : Math.floor(n / 60) +
        (en ? " h" : " godz.") +
        (n % 60 ? " " + (n % 60) + " min" : "");
}
export const enabled = {
  battles: process.env.NEXT_PUBLIC_BATTLES !== "off",
  bounties: process.env.NEXT_PUBLIC_BOUNTIES !== "off",
};
