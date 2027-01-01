/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { submit } from "@/app/cup/actions";
import { listCupEntries } from "@/app/cup/data";
import { Monogram } from "@/components/blocks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { launchCategoryLabel } from "@/lib/launches";
import { getRequestLocale } from "@/lib/site-server";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getRequestLocale()) === "en";
  return { title: en ? "Cup entries - Admin" : "Zgłoszenia do Mistrzostw - Admin" };
}

// Access is checked in the admin layout and again in listCupEntries.
export default async function AdminCupPage({ searchParams }: { searchParams: Promise<{ status?: string; msg?: string }> }) {
  const [{ status, msg }, locale] = await Promise.all([searchParams, getRequestLocale()]);
  const en = locale === "en";
  const c = (pl: string, eng: string) => (en ? eng : pl);
  const { event, entries } = await listCupEntries();
  const labels = {
    pending: c("Do sprawdzenia", "To review"),
    in: c("Zakwalifikowane", "Qualified"),
    out: c("Odrzucone", "Rejected"),
  };
  const filter = status && Object.hasOwn(labels, status) ? (status as keyof typeof labels) : null;
  const count = (s: string) => entries.filter((x) => x.status === s).length;
  const shown = filter ? entries.filter((x) => x.status === filter) : entries;
  const back = "/admin/cup" + (filter ? "?status=" + filter : "");
  const open = event?.phase === "open";
  const phase = {
    draft: c("Zapisy jeszcze nie ruszyły.", "Registration has not started."),
    open: c("Zapisy są otwarte. Do losowania potrzebujesz dokładnie 16, 32 albo 64 zakwalifikowanych.", "Registration is open. The draw needs exactly 16, 32 or 64 qualified projects."),
    picks: c("Po losowaniu, trwa typowanie. Decyzji nie można już zmienić.", "Drawn, predictions are open. Decisions are final."),
    live: c("Trwa głosowanie. Decyzji nie można już zmienić.", "Voting is on. Decisions are final."),
    done: c("Turniej zakończony.", "The cup is finished."),
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-[24px]">{c("Zgłoszenia do Mistrzostw", "Cup entries")}</h2>
          <p className="mt-1 max-w-[62ch] text-sm text-[var(--bc-muted)]">{event ? phase[event.phase] : null}</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/cup?tab=admin">{c("Losowanie i rundy", "Draw and rounds")}</Link>
        </Button>
      </div>

      {msg ? (
        <p role="status" className="rounded-[var(--bc-radius)] bg-[var(--bc-accent-soft)] px-4 py-3 text-sm font-medium">
          {msg === "ok"
            ? c("Decyzja zapisana.", "Decision saved.")
            : c("Nie zapisano. Odśwież stronę, bo etap turnieju lub zgłoszenie mogły się zmienić.", "Not saved. Refresh the page, the cup stage or the entry may have changed.")}
        </p>
      ) : null}

      <nav className="flex flex-wrap gap-2" aria-label={c("Status zgłoszenia", "Entry status")}>
        {[[null, c("Wszystkie", "All"), entries.length] as const, ...Object.entries(labels).map(([k, v]) => [k, v, count(k)] as const)].map(([key, label, n]) => (
          <Link
            key={label}
            href={"/admin/cup" + (key ? "?status=" + key : "")}
            aria-current={filter === key ? "page" : undefined}
            className={cn(
              "rounded-[var(--bc-radius)] border px-3.5 py-2 text-sm font-medium",
              filter === key
                ? "border-transparent bg-[var(--bc-bottle)] text-white dark:bg-[var(--bc-lime)] dark:text-[var(--bc-on)]"
                : "border-[var(--bc-line-strong)] bg-[var(--bc-surface)] hover:bg-[var(--bc-surface-2)]",
            )}
          >
            {label} ({n})
          </Link>
        ))}
      </nav>

      {shown.map((t) => (
        <Card key={t.id} className="p-5 sm:p-6">
          <div className="grid gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
            <div>
              {t.images[0] ? (
                <a href={t.images[0]} target="_blank">
                  <img src={t.images[0]} alt="" loading="lazy" className="aspect-video w-full rounded-[10px] border border-[var(--bc-line)] object-cover" />
                </a>
              ) : (
                <Monogram name={t.title} letters={2} className="h-24 w-24 text-[34px]" />
              )}
              {t.images.length > 1 ? (
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {t.images.slice(1).map((src) => (
                    <a key={src} href={src} target="_blank">
                      <img src={src} alt="" loading="lazy" className="aspect-square w-full rounded-[7px] border border-[var(--bc-line)] object-cover" />
                    </a>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="min-w-0 space-y-3 [overflow-wrap:anywhere]">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-[21px]">{t.title}</h3>
                  <Badge variant={t.status === "in" ? "success" : t.status === "out" ? "destructive" : "secondary"}>{labels[t.status]}</Badge>
                </div>
                <p className="mt-1 text-[15px]">{t.pitch}</p>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
                <a href={t.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 underline underline-offset-4">
                  {c("Otwórz projekt", "Open project")} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                {t.video ? (
                  <a href={t.video} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-4">
                    {c("Film", "Video")}
                  </a>
                ) : null}
                <Link href={"/cup/projekt/" + t.id} className="underline underline-offset-4">
                  {c("Strona w Mistrzostwach", "Cup page")}
                </Link>
              </div>
              <p className="text-[13px] text-[var(--bc-faint)]">{t.url}</p>
              {t.hint ? (
                <p className="whitespace-pre-line rounded-[var(--bc-radius)] bg-[var(--bc-accent-soft)] px-4 py-3 text-sm">
                  <b>{c("Jak wypróbować: ", "How to try it: ")}</b>
                  {t.hint}
                </p>
              ) : null}
              {t.about ? (
                <details className="text-sm">
                  <summary className="w-fit cursor-pointer font-semibold">{c("Pełny opis", "Full description")}</summary>
                  <p className="mt-2 max-w-[70ch] whitespace-pre-line leading-6 text-[var(--bc-muted)]">{t.about}</p>
                </details>
              ) : null}
              <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-[13px] text-[var(--bc-faint)]">{c("Autor", "Author")}</dt>
                  <dd>
                    {t.owner ? (
                      <Link href={"/builders/" + t.owner} className="font-medium underline underline-offset-4">
                        {t.username ?? c("Brak profilu", "No profile")}
                      </Link>
                    ) : (
                      c("Konto usunięte", "Deleted account")
                    )}
                    {t.email ? <span className="block text-[13px] text-[var(--bc-muted)]">{t.email}</span> : null}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-[var(--bc-faint)]">{c("Kategoria", "Category")}</dt>
                  <dd>{launchCategoryLabel(t.category, locale)}</dd>
                </div>
                <div>
                  <dt className="text-[13px] text-[var(--bc-faint)]">{c("W czym powstał", "Built with")}</dt>
                  <dd>{t.tools}</dd>
                </div>
              </dl>
              {open && t.blocked ? (
                <p className="text-sm font-medium text-[var(--bc-danger)]">
                  {c(
                    "To zgłoszenie zablokuje losowanie: konto jest zawieszone lub usunięte albo zmieniła się powiązana Premiera. Odrzuć je lub poproś autora o ponowny zapis.",
                    "This entry will block the draw: the account is suspended or deleted, or the linked launch has changed. Reject it or ask the author to save it again.",
                  )}
                </p>
              ) : null}
              {open && event ? (
                <form action={submit} className="flex flex-wrap gap-2 border-t border-[var(--bc-line)] pt-4">
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="phase" value={event.phase} />
                  <input type="hidden" name="round" value={event.round} />
                  <input type="hidden" name="back" value={back} />
                  {t.status !== "in" ? (
                    <Button type="submit" name="act" value="in">
                      {c("Zakwalifikuj", "Qualify")}
                    </Button>
                  ) : null}
                  {t.status !== "out" ? (
                    <Button type="submit" name="act" value="out" variant="outline">
                      {t.status === "in" ? c("Cofnij i odrzuć", "Undo and reject") : c("Odrzuć", "Reject")}
                    </Button>
                  ) : null}
                </form>
              ) : null}
            </div>
          </div>
        </Card>
      ))}
      {!shown.length ? (
        <Card className="p-10 text-center text-sm text-[var(--bc-muted)]">
          {entries.length ? c("Brak zgłoszeń z tym statusem.", "No entries with this status.") : c("Nie ma jeszcze zgłoszeń. Nowe pojawią się tutaj od razu po wysłaniu.", "No entries yet. New ones appear here as soon as they are sent.")}
        </Card>
      ) : null}
    </div>
  );
}
