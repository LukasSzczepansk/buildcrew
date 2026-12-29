import { z } from "zod";
export const modes = ["flex", "free", "fixed", "hour", "month", "equity", "share"] as const;
export const names = (en: boolean) =>
  en
    ? ["Negotiable", "Unpaid", "Fixed fee", "Hourly", "Monthly", "Equity", "Revenue share"]
    : [
        "Do ustalenia",
        "Bez wynagrodzenia",
        "Za zadanie",
        "Za godzinę",
        "Miesięcznie",
        "Udziały",
        "Podział przychodu",
      ];
export const paid = (mode: string) => ["fixed", "hour", "month"].includes(mode);
export const termSchema = z
  .object({
    mode: z.enum(modes),
    min: z.number().min(0).max(1e9),
    max: z.number().min(0).max(1e9),
    hours: z.enum(["", "1-2", "3-5", "5-10", "10+"]),
  })
  .refine(
    (t) =>
      ["flex", "free"].includes(t.mode) ||
      (t.min > 0 && (!t.max || t.max >= t.min) && (paid(t.mode) || Math.max(t.min, t.max) <= 100)),
    "Invalid compensation range",
  );
export type Terms = z.infer<typeof termSchema>;
export const empty: Terms = { mode: "flex", min: 0, max: 0, hours: "" };
export const prefsSchema = z.object({
  modes: z.array(z.enum(modes)).max(7),
  rate: z.number().min(0).max(1e7),
  ad: z.string().trim().max(350),
});
export type Prefs = z.infer<typeof prefsSchema>;
export function termsText(t: Terms | null | undefined, en: boolean) {
  const v = t ?? empty;
  return (
    names(en)[modes.indexOf(v.mode)] +
    (["flex", "free"].includes(v.mode)
      ? ""
      : " · " + v.min + (v.max > v.min ? "–" + v.max : "") + (paid(v.mode) ? " PLN" : "%")) +
    (v.hours ? " · " + v.hours + (en ? " h/week" : " h/tydz.") : "")
  );
}
export const notice = (en: boolean) =>
  en
    ? "Agree on terms and settle directly outside Buildcreww. We do not handle payments."
    : "Warunki i rozliczenia ustalacie bezpośrednio poza Buildcreww. Serwis nie obsługuje płatności.";
