"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { castVote } from "@/server/actions/social-posts";
import { toast } from "sonner";
export function Poll({
  id,
  options,
  counts: initialCounts,
  mine: initialMine,
  en,
  logged,
}: {
  id: string;
  options: string[];
  counts: number[];
  mine: number;
  en: boolean;
  logged: boolean;
}) {
  const [{ counts, mine }, update] = useState({
    counts: initialCounts,
    mine: initialMine,
  });
  const [pending, setPending] = useState(false),
    router = useRouter(),
    total = counts.reduce((a, b) => a + b, 0);
  return (
    <div className="my-4 grid gap-2">
      {options.map((o, i) => {
        const pct = total ? Math.round((counts[i] * 100) / total) : 0;
        return (
          <button
            key={i}
            className="bc13-option"
            aria-pressed={mine === i}
            disabled={pending}
            onClick={async () => {
              if (!logged) return router.push("/login?next=/s/" + id);
              setPending(true);
              const result = await castVote(id, i).catch(() => false as const);
              setPending(false);
              if (result) update(result);
              else
                toast.error(
                  en ? "Could not vote." : "Nie udało się zagłosować.",
                );
            }}
          >
            <i style={{ width: pct + "%" }} />
            <span>{o}</span>
            <span>{pct}%</span>
          </button>
        );
      })}
      <small>
        {en ? "Votes" : "Głosy"} · {total} ·{" "}
        {logged
          ? en
            ? "One choice, editable"
            : "Jeden wybór, możesz go zmienić"
          : en
            ? "Sign in to vote"
            : "Zaloguj się, aby głosować"}
      </small>
    </div>
  );
}
