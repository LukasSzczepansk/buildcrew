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
  const { e, teams, games, options, comments, votes, picks, rank } = await load(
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
              backgroundImage: "url(/api/launches/images/" + t.cover + ")",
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
            <b>{t.status}</b>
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
                      ? "/cup#join"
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
                    ? c("Zgłoś projekt", "Enter")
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
            {!current.length && (
              <div className="cupGrid steps">
                {[
                  [
                    c("Zgłoś aplikację", "Submit an app"),
                    c(
                      "Wybierz własną Premierę z działającym linkiem. Możesz startować solo, z zespołem lub z AI.",
                      "Choose your published launch. Solo, team and AI projects welcome.",
                    ),
                  ],
                  [
                    c("Wytypuj zwycięzców", "Predict the bracket"),
                    c(
                      "Po losowaniu wytypuj zwycięzców wszystkich par przed pierwszym głosowaniem.",
                      "Pick every winner before voting opens.",
                    ),
                  ],
                  [
                    c("Wybierz mistrza", "Pick a champion"),
                    c(
                      "Wypróbuj obie aplikacje i zagłosuj. Jury przyzna osobny tytuł.",
                      "Try both apps and vote. The jury awards a separate title.",
                    ),
                  ],
                ].map(([title, desc], i) => (
                  <article key={i}>
                    <b className={"stepNo bc-b" + (i + 1) + " bc-c" + (i + 1)}>{i + 1}</b>
                    <h3>{title}</h3>
                    <p>{desc}</p>
                  </article>
                ))}
              </div>
            )}
            {e.phase === "draft" && (
              <>
                <h2>
                  {c(
                    "Przygotuj projekt do zapisów",
                    "Get ready for registration",
                  )}
                </h2>
                <Link className="go" href="/launches/new">
                  {c("Dodaj Premierę", "Publish a launch")} →
                </Link>
              </>
            )}
            {e.phase === "open" && (
              <article id="join">
                <h2>{c("Zgłoszenie", "Registration")}</h2>
                {!uid ? (
                  login
                ) : mine ? (
                  <p>
                    {mine.title} ·{" "}
                    {mine.status === "in"
                      ? c("Zakwalifikowano", "Qualified")
                      : mine.status === "out"
                        ? c("Odrzucono", "Rejected")
                        : c("W ocenie", "Pending")}
                  </p>
                ) : options.length ? (
                  form(
                    "join",
                    c("Wyślij zgłoszenie", "Submit"),
                    <>
                      <select required name="launch" aria-label="App">
                        {options.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.title}
                          </option>
                        ))}
                      </select>
                      <textarea
                        name="pitch"
                        required
                        minLength={10}
                        maxLength={300}
                        placeholder={c(
                          "Dlaczego warto wybrać Twój projekt?",
                          "Why should your app win?",
                        )}
                      />
                      <input
                        required
                        name="tools"
                        maxLength={150}
                        placeholder={c(
                          "Jak powstał? Technologie i narzędzia",
                          "Tools and technologies",
                        )}
                      />
                      <input
                        name="video"
                        type="url"
                        placeholder={c(
                          "Link do filmu (opcjonalnie)",
                          "Video link (optional)",
                        )}
                      />
                      <label>
                        <input
                          required
                          name="accept"
                          type="checkbox"
                          value="yes"
                        />{" "}
                        {c("Akceptuję", "I accept the")}{" "}
                        <Link href="/cup?tab=rules" target="_blank">
                          {tabs.rules}
                        </Link>
                      </label>
                    </>,
                  )
                ) : (
                  <Link href="/launches/new">
                    {c(
                      "Potrzebujesz zatwierdzonej Premiery z linkiem do aplikacji. Dodaj projekt →",
                      "An approved launch with a live link is required. Add a project →",
                    )}
                  </Link>
                )}
              </article>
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
          </>
        )}
        {tab === "teams" && (
          <>
            <h2>
              {tabs.teams} · {qualified.length}
            </h2>
            <div className="cupGrid">{qualified.map((t) => card(t))}</div>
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
          <article>
            <h2>{tabs.rules} · 2027</h2>
            <p>
              {c(
                "Bezpłatny konkurs społeczności Buildcreww. Jedno zgłoszenie na konto. Zgłaszaj własną działającą aplikację, grę lub stronę. Administrator ocenia działanie, kompletność i zgodność z zasadami serwisu. Pary 16, 32 lub 64 zakwalifikowanych projektów są losowane.",
                "Free community contest. One entry per account. Submit your own working app, game or website. Admins check functionality, completeness and platform rules. 16, 32 or 64 qualifiers are randomly paired.",
              )}
            </p>
            <p>
              {c(
                "Jeden niezmienny głos na parę z potwierdzonego konta. Zabronione są boty i multikonta. Administrator może unieważnić nieuczciwe głosy. Wyniki widać po głosie lub zatwierdzeniu rundy. Wygrywa większość, remis rozstrzyga jury. Jury osobno wybiera mistrza za użyteczność, pomysł i wykonanie.",
                "One final vote per match per verified account. No bots or multiple accounts. Admins can void fraudulent votes. Results appear after voting or round approval. Majority wins, jury resolves ties and awards a separate title for usefulness, originality and execution.",
              )}
            </p>
            <p>
              {c(
                "Typy zapisujesz do startu głosowania. Pierwsza runda daje 1 punkt za trafienie, każda kolejna dwa razy więcej. Ranking pokazuje pseudonim i wynik. Gra bez stawek i nagród pieniężnych.",
                "Submit predictions before voting starts. Correct picks earn one point in round one, doubling each round. The leaderboard shows usernames and points. No stakes or cash prizes.",
              )}
            </p>
          </article>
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
