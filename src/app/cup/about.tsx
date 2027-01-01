import { ChevronDown } from "lucide-react";
import type { EventRow } from "./engine";

/** Four stages drawn as the four blocks of the logo. Finished and current stages are filled. */
export function Stages({ phase, en }: { phase: EventRow["phase"]; en: boolean }) {
  const c = (pl: string, eng: string) => (en ? eng : pl);
  const now = { draft: -1, open: 0, picks: 1, live: 2, done: 3 }[phase];
  const stages = [
    [
      c("Zapisy", "Registration"),
      c(
        "Wysyłasz link, opis i zdjęcia. Administrator sprawdza, czy projekt działa, i kwalifikuje go do turnieju.",
        "Send a link, a description and pictures. An admin checks that the project works and qualifies it.",
      ),
    ],
    [
      c("Losowanie i typowanie", "Draw and predictions"),
      c(
        "Zakwalifikowane projekty trafiają losowo do drabinki. Każdy może wytypować zwycięzców wszystkich par i zbierać punkty.",
        "Qualified projects are drawn into the bracket. Anyone can predict every winner and collect points.",
      ),
    ],
    [
      c("Głosowanie", "Voting"),
      c(
        "W każdej parze mierzą się dwa projekty. Wypróbuj oba i oddaj głos. Więcej głosów oznacza awans.",
        "Two projects meet in every match. Try both and vote. The one with more votes goes through.",
      ),
    ],
    [
      c("Finał", "Final"),
      c(
        "Publiczność wybiera mistrza w ostatnim głosowaniu, a jury osobno przyznaje swój tytuł.",
        "The audience picks the champion in the last vote, and the jury awards its own title.",
      ),
    ],
  ];
  return (
    <ol className="stages">
      {stages.map(([title, text], i) => (
        <li key={title} aria-current={i === now ? "step" : undefined}>
          <b className={`stepNo bc-b${i + 1} ${i <= now ? `bc-c${i + 1}` : "bc-free"}`}>{i + 1}</b>
          <h3>{title}</h3>
          {i === now && <small className="now">{c("Teraz", "Now")}</small>}
          <p>{text}</p>
        </li>
      ))}
    </ol>
  );
}

export function Who({ en }: { en: boolean }) {
  const c = (pl: string, eng: string) => (en ? eng : pl);
  return (
        <div className="who">
      <section>
        <h2>{c("Co możesz zgłosić", "What you can enter")}</h2>
        <ul>
          <li>{c("Aplikację, grę lub stronę, którą da się otworzyć i wypróbować.", "An app, a game or a website people can open and try.")}</li>
          <li>{c("Projekt własny: zrobiony solo, w zespole albo z pomocą AI.", "Your own project: built solo, in a team or with AI.")}</li>
          <li>{c("Także wczesną wersję, jeśli jej główna funkcja już działa.", "An early version too, as long as the main feature works.")}</li>
        </ul>
      </section>
      <section>
        <h2>{c("Co z tego masz", "What you get")}</h2>
        <ul>
          <li>{c("Okazję, żeby inni wypróbowali Twój projekt i napisali, co myślą.", "A chance for others to try your project and say what they think.")}</li>
          <li>{c("Stronę każdego pojedynku i grafiki do udostępniania.", "A page for each match and graphics to share.")}</li>
          <li>{c("Szansę na tytuł mistrza publiczności lub jury i miejsce w galerii sław.", "A shot at the audience or jury title and a place in the hall of fame.")}</li>
        </ul>
      </section>
    </div>
  );
}

export function About({ phase, en }: { phase: EventRow["phase"]; en: boolean }) {
  const c = (pl: string, eng: string) => (en ? eng : pl);
  const faq = [
    [
      c("Czy udział jest płatny?", "Does it cost anything?"),
      c("Nie. Zgłoszenie, głosowanie i typowanie są bezpłatne.", "No. Entering, voting and predicting are free."),
    ],
    [
      c("Czy mogę zgłosić projekt zrobiony z AI?", "Can I enter a project built with AI?"),
      c(
        "Tak. Liczy się to, czy działa i do czego się przydaje. Narzędzia wpisujesz w zgłoszeniu.",
        "Yes. What matters is that it works and is useful. You list your tools in the entry.",
      ),
    ],
    [
      c("Działamy w zespole. Kto wysyła zgłoszenie?", "We are a team. Who submits?"),
      c("Jedna osoba ze swojego konta. Na jedno konto przypada jedno zgłoszenie.", "One person, from their own account. Each account can submit one entry."),
    ],
    [
      c("Czy muszę najpierw dodać projekt do Premier?", "Do I need to publish a launch first?"),
      c(
        "Nie. Jeśli ją jednak masz, wybierz ją w formularzu, a opis i okładka uzupełnią się same.",
        "No. If you have one, pick it in the form and its description and cover are filled in for you.",
      ),
    ],
    [
      c("Kiedy kończą się zapisy?", "When does registration close?"),
      c(
        "W chwili losowania par. Od startu głosowania czas do końca rundy pokazuje licznik na górze strony.",
        "When the matches are drawn. Once voting starts, the timer at the top shows the time left in the round.",
      ),
    ],
    [
      c("Co, jeśli pomylę się w zgłoszeniu?", "What if I make a mistake?"),
      c("Do losowania możesz je edytować. Po zmianach sprawdzimy projekt jeszcze raz.", "You can edit it until the draw. We review the project again after changes."),
    ],
    [
      c("Kto może głosować?", "Who can vote?"),
      c(
        "Każdy z kontem Buildcreww i potwierdzonym adresem e-mail. W każdej parze masz jeden głos i nie można go zmienić.",
        "Anyone with a Buildcreww account and a verified email. You get one vote per match and it cannot be changed.",
      ),
    ],
  ];
  return (
    <>
      <h2>{c("Jak to przebiega", "How it works")}</h2>
      <Stages phase={phase} en={en} />
      {!["draft", "open"].includes(phase) && <Who en={en} />}
      <h2>{c("Pytania i odpowiedzi", "Questions and answers")}</h2>
      <div className="faq">
        {faq.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <ChevronDown size={18} aria-hidden="true" />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </>
  );
}
