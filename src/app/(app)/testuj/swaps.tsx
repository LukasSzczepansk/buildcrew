import Link from "next/link";
import { notFound } from "next/navigation";
import { pool } from "@/db";
import { TestForm } from "./forms";
import { Feedback } from "./feedback";
import { TestReputation } from "@/components/profile/test-reputation";

export async function Offer({
  me,
  en,
  target,
  owner,
}: {
  me: string;
  en: boolean;
  target: string;
  owner: string;
}) {
  const t = (pl: string, eng: string) => (en ? eng : pl);
  const { rows } = await pool.query(
    `SELECT t.id,title,version FROM test_rounds t WHERE t.owner=$1 AND NOT closed
 AND remaining>(SELECT count(*) FROM test_swaps s WHERE t.id IN(s.offered,s.requested) AND state='active' AND deadline>now())
 AND NOT EXISTS(SELECT 1 FROM test_reviews WHERE tester=$2 AND round_id=t.id)
 AND NOT EXISTS(SELECT 1 FROM test_swaps s WHERE state='pending' AND offered IN(t.id,$3) AND requested IN(t.id,$3))
 ORDER BY created DESC`,
    [me, owner, target],
  );
  return (
    <>
      <h2>{t("Wymiana 1:1", "1:1 exchange")}</h2>
      <TestReputation id={owner} en={en} />
      {rows.length ? (
        <TestForm
          en={en}
          op="offer"
          id={target}
          label={t("Zaproponuj wymianę", "Propose exchange")}
        >
          <label>
            {t(
              "Który projekt ma sprawdzić druga osoba?",
              "Which project should your partner test?",
            )}
            <select name="offered" required>
              {rows.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} · {p.version}
                </option>
              ))}
            </select>
          </label>
        </TestForm>
      ) : (
        <p>
          {t(
            "Brak dostępnego projektu. Sprawdź swoje propozycje lub dodaj nowy test.",
            "No eligible projects. Check your requests or add a new test.",
          )}
        </p>
      )}
      <div className="flex flex-wrap gap-4">
        <Link className="underline" href="/testuj?tab=new">
          {t("Dodaj test", "New test")}
        </Link>
        <Link className="underline" href="/testuj?tab=swaps">
          {t("Moje wymiany", "My exchanges")}
        </Link>
      </div>
    </>
  );
}
const base = "/testuj?tab=swaps";
export async function Swaps({
  me,
  en,
  id,
  page,
}: {
  me: string;
  en: boolean;
  id: string | null;
  page: number;
}) {
  const t = (pl: string, eng: string) => (en ? eng : pl);
  const { rows } = await pool.query(
    `SELECT s.id,s.submitted_by,s.deadline,s.created,s.state original,
 CASE WHEN s.state='active' AND s.deadline<=now() THEN 'expired' WHEN s.state='pending' AND (a.closed OR b.closed OR a.remaining=0 OR b.remaining=0) THEN 'unavailable' ELSE s.state END status,
 a.owner=$1 outgoing, a.title AS "first",b.title AS "second", partner.id target, partner.owner partner_id,p.username,partner.title,partner.url,partner.version,partner.brief,partner.questions,own.id mine,own.title own_title,own.version own_version
 FROM test_swaps s JOIN test_rounds a ON a.id=s.offered JOIN test_rounds b ON b.id=s.requested
 JOIN test_rounds partner ON partner.id=CASE WHEN a.owner=$1 THEN b.id ELSE a.id END
 JOIN test_rounds own ON own.id=CASE WHEN a.owner=$1 THEN a.id ELSE b.id END
 JOIN profiles p ON p.user_id=partner.owner JOIN users u ON u.id=p.user_id
 WHERE $1 IN(a.owner,b.owner) AND ($2::uuid IS NULL OR s.id=$2) AND NOT u.is_suspended
 AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker_id=$1 AND blocked_id=partner.owner) OR (blocked_id=$1 AND blocker_id=partner.owner))
 ORDER BY (s.state='active' AND s.deadline>now()) DESC NULLS LAST,(s.state='pending') DESC,s.created DESC,s.id LIMIT 13 OFFSET $3`,
    [me, id, id ? 0 : (page - 1) * 12],
  );
  if (id && !rows.length) notFound();
  const status: Record<string, string> = {
    declined: t("Odrzucona", "Declined"),
    cancelled: t("Wycofana", "Cancelled"),
    done: t("Ukończona", "Completed"),
    expired: t("Minął termin", "Expired"),
    unavailable: t("Brak miejsc", "Full"),
  };
  const chat =
    id && ["active", "done", "expired"].includes(rows[0].status)
      ? (
          await pool.query(
            "SELECT id,body,sender,created FROM swap_messages WHERE swap_id=$1 ORDER BY created DESC LIMIT 100",
            [id],
          )
        ).rows.reverse()
      : [];
  return (
    <div className="grid gap-4 max-w-3xl">
      {id && <Link href={base}>← {t("Moje wymiany", "My exchanges")}</Link>}
      {!rows.length && (
        <section className="tx-panel">
          <h2>{t("Nie masz jeszcze wymian", "No exchanges yet")}</h2>
          <Link className="tx-primary" href="/testuj">
            {t("Znajdź projekt do testów", "Find a project")}
          </Link>
        </section>
      )}
      {rows.slice(0, 12).map((s) => {
        const sent = s.submitted_by === me;
        const label =
          status[s.status] ??
          (s.status === "pending"
            ? s.outgoing
              ? t("Wysłana propozycja", "Request sent")
              : t("Czeka na Twoją decyzję", "Needs your reply")
            : sent
              ? t("Czekasz na drugą opinię", "Waiting for partner")
              : t("Twój ruch · wyślij opinię", "Your turn to review"));
        return (
          <article className="tx-panel" key={s.id}>
            <div className="flex flex-wrap gap-2 justify-between">
              <strong>{label}</strong>
              <small>
                {s.username} ·{" "}
                {s.created.toLocaleDateString(en ? "en-GB" : "pl-PL")}
              </small>
            </div>
            <h2>
              <Link href={base + "&id=" + s.id}>
                {s.first} ↔ {s.second}
              </Link>
            </h2>
            {s.status === "active" && (
              <b>
                {t("Termin", "Deadline")} ·{" "}
                {s.deadline.toLocaleString(en ? "en-GB" : "pl-PL", {
                  timeZone: "Europe/Warsaw",
                  dateStyle: "medium",
                  timeStyle: "short",
                })}{" "}
                ({t("czas polski", "Warsaw time")})
              </b>
            )}
            {!id ? (
              <Link className="tx-secondary" href={base + "&id=" + s.id}>
                {t("Otwórz wymianę →", "Open exchange →")}
              </Link>
            ) : (
              <>
                <p>
                  {t("Twój projekt", "Your project")} · {s.own_title} (
                  {s.own_version})
                </p>
                <div className="border-y border-[var(--bc-line)] py-4 grid gap-2">
                  <strong>
                    {t("Do sprawdzenia", "Your assignment")} · {s.title} (
                    {s.version})
                  </strong>
                  <p className="whitespace-pre-wrap">{s.brief}</p>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow ugc"
                    className="underline"
                  >
                    {new URL(s.url).hostname} ↗
                  </a>
                  <TestReputation id={s.partner_id} en={en} />
                </div>
                {s.status === "pending" && (
                  <>
                    {s.questions.map((q: string, i: number) => (
                      <p key={i}>
                        {i + 1}. {q}
                      </p>
                    ))}
                    <div className="flex flex-wrap gap-3">
                      {s.outgoing ? (
                        <TestForm
                          en={en}
                          op="cancel"
                          id={s.id}
                          label={t("Wycofaj", "Withdraw")}
                        />
                      ) : (
                        <>
                          <TestForm
                            en={en}
                            op="accept"
                            id={s.id}
                            label={t(
                              "Akceptuję · 48 godz.",
                              "Accept · 48 hours",
                            )}
                          />
                          <TestForm
                            en={en}
                            op="decline"
                            id={s.id}
                            label={t("Odrzuć", "Decline")}
                          />
                        </>
                      )}
                    </div>
                  </>
                )}
                {s.status === "active" &&
                  (sent ? (
                    <p>
                      {t(
                        "Twoja opinia jest zapisana. Odblokujemy obie, gdy druga osoba wyśle swoją.",
                        "Review saved. Both reviews unlock when your partner submits theirs.",
                      )}
                    </p>
                  ) : (
                    <Feedback en={en} id={s.id} questions={s.questions} swap />
                  ))}
                {s.status === "expired" && (
                  <p>
                    {t(
                      "Nie otrzymaliśmy obu opinii w terminie. Nie zostały udostępnione.",
                      "Both reviews were not submitted in time. No reviews were shared.",
                    )}
                  </p>
                )}
                {s.status === "done" && (
                  <div className="flex gap-3 flex-wrap">
                    <Link
                      className="tx-primary"
                      href={
                        "/testuj?tab=mine&id=" +
                        s.mine +
                        "#tester-" +
                        s.partner_id
                      }
                    >
                      {t("Otrzymana opinia", "Received review")}
                    </Link>
                    <Link
                      className="tx-secondary"
                      href={"/testuj?tab=history&id=" + s.target}
                    >
                      {t("Wysłana opinia", "Sent review")}
                    </Link>
                  </div>
                )}
                {["active", "done", "expired"].includes(s.status) && (
                  <section className="grid gap-3 border-t border-[var(--bc-line)] pt-4">
                    <h2>{t("Czat wymiany", "Exchange chat")}</h2>
                    {chat.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-lg bg-[var(--bc-surface-subtle)] p-3"
                      >
                        <small>
                          {m.sender === me ? t("Ty", "You") : s.username}
                        </small>
                        <p className="whitespace-pre-wrap">{m.body}</p>
                      </div>
                    ))}
                    {s.status !== "expired" && (
                      <TestForm
                        key={chat.at(-1)?.id ?? "empty"}
                        op="message"
                        en={en}
                        id={s.id}
                        label={t("Wyślij", "Send")}
                      >
                        <textarea
                          aria-label={t("Wiadomość", "Message")}
                          name="body"
                          maxLength={1000}
                          required
                          placeholder={t(
                            "Napisz wiadomość…",
                            "Write a message…",
                          )}
                        />
                      </TestForm>
                    )}
                  </section>
                )}
              </>
            )}
          </article>
        );
      })}
      {!id && (
        <div className="flex gap-5">
          {page > 1 && (
            <Link href={base + "&page=" + (page - 1)}>
              ← {t("Wstecz", "Previous")}
            </Link>
          )}
          {rows.length > 12 && (
            <Link href={base + "&page=" + (page + 1)}>
              {t("Dalej", "Next")} →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
