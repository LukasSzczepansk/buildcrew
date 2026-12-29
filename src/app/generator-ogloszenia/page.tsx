import Link from "next/link";
import { SITE_URL } from "@/lib/site-config";
import Generator from "./generator";

const title = "Generator ogłoszenia o współpracy – szukam ludzi do projektu | Buildcreww";
const description = "Napisz ogłoszenie na grupę na Facebooku lub Discordzie. Podaj rolę, zadanie i warunki współpracy. Skopiuj gotowy tekst bez zakładania konta.";
const url = SITE_URL + "/generator-ogloszenia";
export const metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title: "Szukasz ludzi do projektu? Przygotuj ogłoszenie", description, url,
    images: [{ url: SITE_URL + "/share/buildcreww-team-v1.png", width: 1200, height: 630 }] },
};
export default function Page() {
  return <main lang="pl" className="mx-auto max-w-6xl px-5 py-9 sm:px-10">
    <nav className="flex items-center justify-between text-sm"><Link className="text-xl font-bold tracking-tight" href="/">Buildcreww</Link><Link href="/explore/projects">Zobacz projekty →</Link></nav>
    <h1 className="mt-14 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Generator ogłoszenia o współpracy</h1>
    <p className="mt-4 max-w-2xl leading-7 text-[var(--bc-muted)]">Uzupełnij pola i skopiuj tekst na Facebooka lub Discorda. Treść pozostaje w przeglądarce do zamknięcia lub odświeżenia strony. Konto nie jest potrzebne.</p>
    <Generator/>
    <section className="my-12 max-w-2xl space-y-4 leading-7">
      <h2 className="text-2xl font-semibold">Jak napisać ogłoszenie, na które łatwo odpowiedzieć?</h2>
      <p>Opisz pierwsze zadanie tak, żeby ktoś mógł ocenić, czy znajdzie na nie czas. Jeśli masz już prototyp, dodaj publiczny link. Podaj stawkę albo zaznacz wprost, że współpraca jest bezpłatna.</p>
      <h3 className="font-semibold">Przykład ogłoszenia do grupy UX/UI</h3>
      <blockquote className="border-l-4 border-[#a5d748] pl-5">Szukam osoby od UX/UI do aplikacji dla kół naukowych. Działa już zapis na wydarzenie. Potrzebuję pomocy w skróceniu formularza na telefonie. Na początek proponuję jedną makietę i rozmowę w piątek. To bezpłatny projekt do portfolio, około 3 godzin. Jeśli chcesz dołączyć, napisz mi, co zmieniłbyś w formularzu.</blockquote>
      <Link className="block underline" href="/poradniki/jak-zbudowac-zespol-do-projektu">Jak zbudować zespół do projektu?</Link>
    </section>
  </main>;
}
