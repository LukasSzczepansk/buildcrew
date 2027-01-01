import Link from "next/link";
import type { ReactNode } from "react";
import { Monogram } from "@/components/blocks";
import { notFound } from "next/navigation";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { getRequestLocale } from "@/lib/site-server";
import { LaunchesHeader } from "@/components/launches/launches-header";
import { load, type Team } from "./data";
import { submit } from "./actions";
import { Challenge, Picks, Send, Timer, Share } from "./client";
import { BracketArt } from "./bracket-art";
import { About, Who } from "./about";
import "./cup.css";

export async function Cup({
  tab,
  match,
  msg,
}: {
  tab: string;
  match: number;
  msg?: string;
}) {
  const [u, locale] = await Promise.all([getCurrentUser(), getRequestLocale()]);
  const en = locale === "en",
    c = (pl: string, eng: string) => (en ? eng : pl);
  const uid = u?.emailVerified && !u.isSuspended ? u.id : null;
  const admin = !!uid && !!u && isAdmin(u.email, u.systemRole);
  const tabs: Record<string, string> = {
    home: c("Przegląd", "Overview"),
    games: c("Głosowanie", "Vote"),
    bracket: c("Drabinka", "Bracket"),
    teams: c("Uczestnicy", "Teams"),
    picks: c("Typer", "Predict"),
    rank: c("Ranking", "Ranking"),
    hall: c("Galeria sław", "Hall of fame"),
    rules: c("Zasady", "Rules"),
    ...(admin ? { admin: "Admin" } : {}),
  };
  if (!Object.hasOwn(tabs, tab)) notFound();
  const { e, teams, games, comments, votes, picks, rank } = await load(
    uid,
    admin,
    match,
    tab,
  );
  const qualified = teams.filter((t) => t.status === "in"),
    mine = teams.find((t) => t.own);
  const names = Object.fromEntries(teams.map((t) => [t.id, t.title]));
  // Neighbouring seeds always get different colours, so the two sides of a pair never look alike.
  const colors = Object.fromEntries(
    teams.map((t) => [t.id, ((t.seed ?? t.id) % 4) + 1]),
  );
  const g = games.find((x) => x.id === match);
  if (match && (!g || !g.a)) notFound();
  const current = games.filter((x) => x.round === e.round);
  const active = e.phase === "live" && !!e.deadline && +e.deadline > Date.now();
  const champ = games.at(-1)?.winner;
  const stage = (r: number) => {
    const count = e.size / 2 ** r;
    return count === 1
      ? c("Finał", "Final")
      : count === 2
        ? c("Półfinały", "Semi-finals")
        : count === 4
          ? c("Ćwierćfinały", "Quarter-finals")
          : c("1/" + count + " finału", "Round of " + count * 2);
  };
  const phase = {
    draft: c("Przed zapisami", "Coming soon"),
    open: c("Zapisy otwarte", "Registration open"),
    picks: c("Czas na typowanie", "Predictions open"),
    live: stage(e.round),
    done: c("Wyniki", "Results"),
  }[e.phase];
  const back = match ? "/cup/mecz/" + match : "/cup?tab=" + tab;
  const login = u ? (
    <p>
      {c(
        "Potwierdź adres e-mail na aktywnym koncie.",
        "Verify your email on an active account.",
      )}
    </p>
  ) : (
    <Link className="go" href={"/login?next=" + encodeURIComponent(back)}>
      {c("Zaloguj się", "Log in")}
    </Link>
  );
  function form(act: string, label: string, children?: ReactNode, id = 0) {
    return (
      <form action={submit}>
        <input type="hidden" name="act" value={act} />
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="round" value={e.round} />
        <input type="hidden" name="phase" value={e.phase} />
        <input type="hidden" name="back" value={back} />
        {children}
        {label && <Send label={label} />}
      </form>
    );
  }
  const confirm = (
    <label>
      <input required name="confirm" type="checkbox" value="yes" />{" "}
      {c(
        "Potwierdzam nieodwracalną zmianę etapu",
        "Confirm permanent phase change",
      )}
    </label>
  );
  function card(t: Team, game?: typeof g) {
    const count = game?.a === t.id ? game.va : game?.vb;
    const total = (game?.va || 0) + (game?.vb || 0);
    return (
      <article key={t.id} className={game?.winner === t.id ? "champ" : ""}>
        {t.cover ? (
          <div
            className="cover"
            style={{
              backgroundImage: "url(" + t.cover + ")",
            }}
          />
        ) : (
          <div className={"cover mono bc-c" + colors[t.id]}>{t.title.slice(0, 2)}</div>
        )}
        <small>
          {t.username ? "@" + t.username : "Buildcreww"} · {t.tools}
        </small>
        <h3>{t.title}</h3>
        <p>{t.pitch}</p>
        <div className="cupRow">
          <a href={t.url} target="_blank" rel="noopener noreferrer nofollow">
            {c("Wypróbuj", "Try it")} ↗
          </a>
          <Link href={"/cup/projekt/" + t.id}>{c("Opis i zdjęcia", "Details")}</Link>
          {t.slug && (
            <Link href={"/launches/" + t.slug}>{c("Premiera", "Launch")}</Link>
          )}
          {t.video && (
            <a
              href={t.video}
              target="_blank"
              rel="noopener noreferrer nofollow"
            >
              {c("Film", "Video")} ↗
            </a>
          )}
        </div>
        {game && (
          <>
            {game.mine === t.id && <b>✓ {c("Twój głos", "Your vote")}</b>}
            {game.winner === t.id && <b>★ {c("Zwycięzca", "Winner")}</b>}
            {count != null && (
              <div>
                <progress max={total || 1} value={count} />
                <b>
                  {count} · {total ? Math.round((count / total) * 100) : 0}%
                </b>
              </div>
            )}
            {active &&
              game.round === e.round &&
              !game.mine &&
              uid &&
              form(
                "vote",
                c("Głosuję na ", "Vote for ") + t.title,
                <>
                  <input type="hidden" name="choice" value={t.id} />
                  <Challenge />
                </>,
                game.id,
              )}
          </>
        )}
        {tab === "admin" && e.phase === "open" && (
          <>
            <b>
              {t.status === "in"
                ? c("Zakwalifikowano", "Qualified")
                : t.status === "out"
                  ? c("Odrzucono", "Rejected")
                  : c("Czeka na decyzję", "Waiting for review")}
            </b>
            <div className="cupRow">
              {form("in", c("Zakwalifikuj", "Approve"), null, t.id)}
              {form("out", c("Odrzuć", "Reject"), null, t.id)}
            </div>
          </>
        )}
      </article>
    );
  }
  const empty = (
    <p>
      {c("Pary pojawią się po losowaniu.", "Matchups appear after the draw.")}
    </p>
  );
  const list = (r: number) => (
    <div className="pairs">
      {games
        .filter((x) => x.round === r)
        .map((x) => {
          const body = (
            <>
              <small>
                {c("Para", "Match")} #{x.id}
                {x.mine ? " · " + c("głos oddany", "voted") : ""}
              </small>
              {[x.a, x.b].map((id, i) => (
                <div className={id && x.winner === id ? "won" : ""} key={i}>
                  <span>
                    {id ? (
                      <Monogram name={names[id]} color={colors[id]} className="seed" />
                    ) : (
                      <i className="seed bc-b1 bc-free" aria-hidden="true" />
                    )}
                    {id
                      ? names[id]
                      : c("Zwycięzca #", "Winner of #") + (2 * x.id - e.size + i)}
                  </span>
                  <b>{i ? x.vb : x.va}</b>
                </div>
              ))}
            </>
          );
          return x.a ? (
            <Link key={x.id} href={"/cup/mecz/" + x.id}>
              {body}
            </Link>
          ) : (
            <section key={x.id}>{body}</section>
          );
        })}
    </div>
  );
  const next =
    current.find((x) => x.id > match && !x.mine) ??
    current.find((x) => x.id !== match && !x.mine);
  return (
    <>
      <LaunchesHeader section="cup" />
      <main className="cup">
        <header className="dark bc-bottle">
          <div>
            <small>Buildcreww Cup 2027</small>
            <h1>
              {match
                ? names[g!.a!] + (g!.b ? " vs " + names[g!.b] : "")
                : c("Mistrzostwa Polski Aplikacji", "Polish App Championships")}
            </h1>
            {!match && tab === "home" && (
              <p className="lead">
                {c(
                  "Turniej dla twórców aplikacji, gier i stron. Projekty grają w parach, a o awansie decydują głosy.",
                  "A tournament for apps, games and websites. Projects meet in pairs and votes decide who goes through.",
                )}
              </p>
            )}
            <div className="cupRow">
              <b>
                {match ? stage(g!.round) + ". " : ""}
                {match && g?.round === e.round && e.phase === "live"
                  ? c("Limit czasu", "Time left")
                  : phase}
              </b>
              {e.deadline && <Timer en={en} end={+e.deadline} />}
              {!match && (
                <Link
                  className="gold"
                  href={
                    e.phase === "open"
                      ? uid
                        ? "/cup/zglos"
                        : "/cup#join"
                      : e.phase === "picks"
                        ? "/cup?tab=picks"
                        : e.phase === "live"
                          ? "/cup?tab=games"
                          : e.phase === "done"
                            ? "/cup?tab=hall"
                            : "/cup?tab=rules"
                  }
                >
                  {e.phase === "open"
                    ? mine
                      ? c("Edytuj zgłoszenie", "Edit entry")
                      : c("Zgłoś projekt", "Enter your project")
                    : e.phase === "picks"
                      ? tabs.picks
                      : e.phase === "live"
                        ? tabs.games
                        : e.phase === "done"
                          ? tabs.hall
                          : tabs.rules}
                </Link>
              )}
            </div>
          </div>
          {!match && <BracketArt games={games} size={e.size} colors={colors} />}
        </header>
        <nav>
          {Object.entries(tabs).map(([k, v]) => (
            <Link
              aria-current={tab === k ? "page" : undefined}
              href={"/cup?tab=" + k}
              key={k}
            >
              {v}
            </Link>
          ))}
        </nav>
        {msg && (
          <article role="status">
            {msg === "ok"
              ? c("Zapisano.", "Saved.")
              : msg === "joined"
                ? c(
                    "Zgłoszenie wysłane. Sprawdzimy projekt, a decyzję zobaczysz na tej stronie.",
                    "Entry sent. We will check the project and show the decision on this page.",
                  )
              : msg === "edited"
                ? c("Zmiany zapisane. Sprawdzimy projekt jeszcze raz.", "Changes saved. We will review the project again.")
              : msg === "left"
                ? c(
                    "Zgłoszenie wycofane. Do losowania możesz wysłać nowe.",
                    "Entry withdrawn. You can submit a new one until the draw.",
                  )
              : msg === "duplicate"
                ? c("Głos lub zgłoszenie już istnieje.", "Already recorded.")
                : c(
                    "Nie zapisano. Sprawdź dane, termin i aktualny etap. Komentarze można dodawać co 30 s.",
                    "Not saved. Check input, deadline and stage. Comments have a 30s cooldown.",
                  )}
          </article>
        )}
        {tab === "home" && (
          <>
            {["draft", "open"].includes(e.phase) && (
              <div className="intro">
                <section>
                  <h2>{c("O co chodzi?", "What is this?")}</h2>
                  <p>
                    {c(
                      "Mistrzostwa to turniej aplikacji zrobionych przez społeczność, rozgrywany jak puchar w piłce. W każdej parze spotykają się dwa projekty. Ludzie je otwierają, sprawdzają i głosują na lepszy. Zwycięzca gra dalej, aż zostanie jeden.",
                      "The Cup is a tournament for apps built by the community, played like a football cup. Two projects meet in every match. People open them, try them and vote for the better one. The winner plays on until only one is left.",
                    )}
                  </p>
                  <p>
                    {c(
                      "W turnieju zagra 16, 32 albo 64 projektów, zależnie od liczby dobrych zgłoszeń. Nie potrzebujesz firmy ani zespołu. Wystarczy działający link.",
                      "The bracket will have 16, 32 or 64 projects, depending on how many good entries come in. You do not need a company or a team, just a working link.",
                    )}
                  </p>
                  {qualified.length > 0 && (
                    <p>
                      <Link className="under" href="/cup?tab=teams">
                        {c("Zakwalifikowane projekty: ", "Qualified projects: ") + qualified.length}
                      </Link>
                    </p>
                  )}
                  <Who en={en} />
                </section>
                <article id="join">
                  {e.phase === "draft" ? (
                    <>
                      <h2>{c("Zapisy jeszcze nie ruszyły", "Registration is not open yet")}</h2>
                      <p>
                        {c(
                          "Gdy się otworzą, w tym miejscu pojawi się formularz. Przygotuj działający link, opis, miniaturę i kilka zdjęć.",
                          "The form will appear here once it opens. Have a working link, a description, a thumbnail and a few pictures ready.",
                        )}
                      </p>
                      {!u && (
                        <Link className="go" href="/signup?next=/cup">
                          {c("Załóż konto", "Create an account")}
                        </Link>
                      )}
                      {admin && (
                        <div className="adminNote">
                          <p>
                            {c(
                              "Widzisz to jako administrator. Po otwarciu każdy z kontem będzie mógł wysłać zgłoszenie.",
                              "Only admins see this. Once open, anyone with an account can enter.",
                            )}
                          </p>
                          {form("open", c("Otwórz zapisy", "Open registration"), confirm)}
                        </div>
                      )}
                    </>
                  ) : mine ? (
                    <>
                      {mine.cover && (
                        <div className="cover" style={{ backgroundImage: "url(" + mine.cover + ")" }} />
                      )}
                      <h2>{mine.title}</h2>
                      <p className={"status " + mine.status}>
                        {mine.status === "in"
                          ? c("Zakwalifikowano. Czekaj na losowanie par.", "Qualified. Wait for the draw.")
                          : mine.status === "out"
                            ? c("Nie zakwalifikowano. Popraw projekt i zapisz zgłoszenie jeszcze raz.", "Not qualified. Improve the project and save the entry again.")
                            : c("Zgłoszenie czeka na sprawdzenie.", "Your entry is waiting for review.")}
                      </p>
                      <p>{mine.pitch}</p>
                      <div className="cupRow">
                        <Link className="go" href="/cup/zglos">
                          {c("Edytuj", "Edit")}
                        </Link>
                        <Link href={"/cup/projekt/" + mine.id}>{c("Zobacz stronę projektu", "View project page")}</Link>
                      </div>
                      <details className="leave">
                        <summary>{c("Wycofaj zgłoszenie", "Withdraw entry")}</summary>
                        {form(
                          "leave",
                          c("Tak, wycofaj", "Yes, withdraw"),
                          <>
                            <input type="hidden" name="confirm" value="yes" />
                            <p>
                              {c(
                                "Zgłoszenie zniknie z listy. Do losowania możesz wysłać nowe.",
                                "Your entry will be removed. You can submit a new one until the draw.",
                              )}
                            </p>
                          </>,
                        )}
                      </details>
                    </>
                  ) : uid ? (
                    <>
                      <h2>{c("Zgłoś projekt", "Enter your project")}</h2>
                      <p>{c("Zajmie to kilka minut. Przygotuj:", "It takes a few minutes. Have ready:")}</p>
                      <ul className="need">
                        <li>{c("działający link", "a working link")}</li>
                        <li>{c("krótki i pełny opis", "a short and a full description")}</li>
                        <li>{c("miniaturę i do 4 dodatkowych zdjęć", "a thumbnail and up to 4 more pictures")}</li>
                      </ul>
                      <Link className="go" href="/cup/zglos">
                        {c("Wypełnij zgłoszenie", "Fill in the entry")}
                      </Link>
                    </>
                  ) : (
                    <>
                      <h2>{c("Zapisy są otwarte", "Registration is open")}</h2>
                      <p>
                        {c(
                          "Do zgłoszenia potrzebujesz darmowego konta. Potem dodajesz link, opis i zdjęcia projektu.",
                          "You need a free account to enter. Then add a link, a description and pictures.",
                        )}
                      </p>
                      {u ? (
                        login
                      ) : (
                        <div className="cupRow">
                          <Link className="go" href="/signup?next=/cup/zglos">
                            {c("Załóż konto i zgłoś projekt", "Create an account and enter")}
                          </Link>
                          <Link href="/login?next=/cup/zglos">{c("Mam już konto", "I have an account")}</Link>
                        </div>
                      )}
                    </>
                  )}
                </article>
              </div>
            )}
            {champ && <h2>★ {names[champ]}</h2>}
            {current.length > 0 && (
              <>
                <h2>{stage(e.round)}</h2>
                {list(e.round)}
              </>
            )}
            {mine?.seed && (
              <Share title={mine.title} subtitle={phase} en={en} />
            )}
            <About phase={e.phase} en={en} />
          </>
        )}
        {tab === "teams" && (
          <>
            <h2>
              {tabs.teams} · {qualified.length}
            </h2>
            {!qualified.length && (
              <p>
                {c("Nie ma jeszcze zakwalifikowanych projektów.", "No qualified projects yet.")}{" "}
                {e.phase === "open" && (
                  <Link className="under" href="/cup#join">
                    {c("Zgłoś swój", "Enter yours")}
                  </Link>
                )}
              </p>
            )}
            <div className="cupGrid teams">{qualified.map((t) => card(t))}</div>
          </>
        )}
        {tab === "games" &&
          !match &&
          (current.length ? (
            <>
              <h2>{stage(e.round)}</h2>
              {list(e.round)}
            </>
          ) : (
            empty
          ))}
        {g && (
          <>
            <div className="duel">
              {[g.a, g.b].map((id) =>
                card(
                  teams.find((t) => t.id === id)!,
                  g,
                ),
              )}
            </div>
            {!uid && active && login}
            {next && active && (
              <Link className="go" href={"/cup/mecz/" + next.id}>
                {c("Kolejny pojedynek", "Next matchup")} →
              </Link>
            )}
            <Share
              en={en}
              title={names[g.a!] + " vs " + names[g.b!]}
              subtitle={
                g.winner
                  ? "★ " + names[g.winner]
                  : stage(g.round) + " · #" + match
              }
            />
            <h2>{c("Dyskusja", "Discussion")}</h2>
            {uid
              ? form(
                  "comment",
                  c("Dodaj komentarz", "Post"),
                  <textarea
                    required
                    name="body"
                    minLength={2}
                    maxLength={400}
                    aria-label="Comment"
                  />,
                  match,
                )
              : !active && login}
            {comments.map((x) => (
              <article key={x.id}>
                <b>{x.username || "Builder"}</b>
                <p>{x.body}</p>
                {admin && form("remove", c("Usuń", "Remove"), null, x.id)}
              </article>
            ))}
            {admin && e.phase === "live" && g.round === e.round && (
              <details>
                <summary>
                  {c("Kontrola głosów", "Review votes")} ({votes.length})
                </summary>
                {votes.map((v) => (
                  <div key={v.voter}>
                    {v.created.toISOString()} · {v.voter} · {names[v.choice]}
                    {form(
                      "invalidate",
                      v.invalid
                        ? c("Przywróć", "Restore")
                        : c("Unieważnij", "Invalidate"),
                      <input type="hidden" name="voter" value={v.voter} />,
                      match,
                    )}
                  </div>
                ))}
              </details>
            )}
          </>
        )}
        {tab === "bracket" &&
          (games.length ? (
            <div className="tree">
              {Array.from({ length: Math.log2(e.size) }, (_, i) => (
                <div key={i}>
                  <h3>{stage(i + 1)}</h3>
                  {list(i + 1)}
                </div>
              ))}
            </div>
          ) : (
            empty
          ))}
        {tab === "picks" &&
          (!games.length ? (
            empty
          ) : !uid ? (
            login
          ) : e.phase === "picks" ? (
            form(
              "pick",
              "",
              <Picks games={games} initial={picks} names={names} en={en} />,
            )
          ) : (
            <>
              <p>{c("Typowanie zakończone.", "Predictions closed.")}</p>
              {games
                .filter((x) => picks[x.id])
                .map((x) => (
                  <p key={x.id}>
                    #{x.id} · {names[picks[x.id]]}{" "}
                    {x.winner === picks[x.id] ? "+" + 2 ** (x.round - 1) : ""}
                  </p>
                ))}
            </>
          ))}
        {tab === "rank" && (
          <>
            <h2>Top 100 · {tabs.picks}</h2>
            {!rank.length && (
              <p>
                {c("Czekamy na pierwsze typy.", "Waiting for predictions.")}
              </p>
            )}
            {rank.map((r, i) => (
              <article key={i} className="rankRow">
                <b>{i + 1}</b>
                <span>{r.username || "Builder"}</span>
                <b>
                  {r.score} {c("pkt", "pts")}
                </b>
              </article>
            ))}
          </>
        )}
        {tab === "hall" && (
          <>
            <h2>2027</h2>
            <div className="cupGrid">
              {[
                [c("Mistrz publiczności", "Audience champion"), champ] as const,
                [c("Mistrz jury", "Jury champion"), e.jury] as const,
              ].map(([title, id]) => (
                <article key={title} className={id ? "crown" : ""}>
                  <p>{title}</p>
                  <h3>{id ? names[id] : c("Jeszcze nieznany", "Not decided yet")}</h3>
                </article>
              ))}
            </div>
          </>
        )}
        {tab === "rules" && (
          <div className="rules">
            <h2>{tabs.rules}</h2>
            {[
              [
                c("Zgłoszenia", "Entries"),
                c(
                  "Konkurs jest bezpłatny. Na jedno konto przypada jedno zgłoszenie. Zgłaszasz własną, działającą aplikację, grę lub stronę: podajesz link, opis i zdjęcia albo wybierasz swoją Premierę. Administrator sprawdza działanie, kompletność i zgodność z zasadami serwisu. Do losowania możesz edytować lub wycofać zgłoszenie. Po edycji sprawdzamy je ponownie.",
                  "The contest is free. Each account can submit one entry. Enter your own working app, game or website: add a link, a description and pictures, or pick your launch. An admin checks that it works, is complete and follows the platform rules. You can edit or withdraw until the draw. Edited entries are reviewed again.",
                ),
              ],
              [
                c("Drabinka", "Bracket"),
                c(
                  "Zakwalifikowane projekty, 16, 32 lub 64, są losowane w pary. Zwycięzca pary przechodzi do kolejnej rundy.",
                  "The 16, 32 or 64 qualified projects are randomly paired. The winner of each match moves on.",
                ),
              ],
              [
                c("Głosowanie", "Voting"),
                c(
                  "Z potwierdzonego konta oddajesz jeden głos na parę i nie możesz go zmienić. Boty i dodatkowe konta są zabronione, a administrator może unieważnić nieuczciwe głosy. Wynik widzisz po oddaniu głosu albo po zatwierdzeniu rundy. Wygrywa większość, a remis rozstrzyga jury.",
                  "Each verified account has one vote per match and cannot change it. Bots and extra accounts are forbidden, and admins can void unfair votes. You see the score after voting or once the round is approved. The majority wins and the jury breaks ties.",
                ),
              ],
              [
                c("Tytuł jury", "Jury title"),
                c(
                  "Jury osobno wybiera swojego mistrza. Ocenia użyteczność, pomysł i wykonanie.",
                  "The jury picks its own champion based on usefulness, originality and execution.",
                ),
              ],
              [
                c("Typer", "Predictions"),
                c(
                  "Typy zapisujesz do startu głosowania. Trafienie w pierwszej rundzie daje 1 punkt, a w każdej kolejnej dwa razy więcej. Ranking pokazuje pseudonim i wynik. Gra jest bez stawek i nagród pieniężnych.",
                  "Save your picks before voting starts. A correct pick in round one is worth 1 point, doubling every round. The ranking shows usernames and points. There are no stakes or cash prizes.",
                ),
              ],
            ].map(([title, text]) => (
              <section key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </section>
            ))}
          </div>
        )}
        {admin && tab === "admin" && (
          <>
            <h2>
              {phase} · {qualified.length} / {teams.length}
            </h2>
            {e.phase === "draft" &&
              form("open", c("Otwórz zapisy", "Open registration"), confirm)}
            {e.phase === "open" && (
              <>
                {form(
                  "draw",
                  c("Zamknij zapisy i losuj", "Close and draw"),
                  <>
                    <select name="size" aria-label="Size">
                      {[16, 32, 64].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    {confirm}
                  </>,
                )}
                <div className="cupGrid">{teams.map((t) => card(t))}</div>
              </>
            )}
            {(e.phase === "picks" || (e.phase === "live" && !active)) &&
              form(
                "next",
                e.phase === "picks"
                  ? c("Rozpocznij głosowanie", "Start voting")
                  : c(
                      "Zatwierdź wyniki i awanse",
                      "Confirm results and advance",
                    ),
                <>
                  {current
                    .filter((x) => x.va === x.vb)
                    .map((x) => (
                      <label key={x.id}>
                        {c("Remis", "Tie")} #{x.id}
                        <select required name={"tie" + x.id}>
                          <option value="">-</option>
                          {[x.a!, x.b!].map((id) => (
                            <option key={id} value={id}>
                              {names[id]}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  {current.length !== 1 && (
                    <label>
                      {c("Czas kolejnej rundy (godziny)", "Next round (hours)")}
                      <input
                        type="number"
                        name="hours"
                        defaultValue={48}
                        min={1}
                        max={168}
                        required
                      />
                    </label>
                  )}
                  {confirm}
                </>,
              )}
            {current.length > 0 && list(e.round)}
            {e.phase === "done" && (
              <form action={submit}>
                <input type="hidden" name="act" value="jury" />
                <input type="hidden" name="phase" value="done" />
                <input type="hidden" name="round" value={e.round} />
                <input type="hidden" name="back" value={back} />
                <select
                  name="id"
                  defaultValue={e.jury || ""}
                  required
                  aria-label="Jury"
                >
                  <option value="">-</option>
                  {qualified.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
                <Send label={c("Zapisz mistrza jury", "Save jury champion")} />
              </form>
            )}
          </>
        )}
      </main>
    </>
  );
}
