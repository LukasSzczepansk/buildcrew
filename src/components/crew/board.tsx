"use client";
import { mark } from "@/server/actions/crew";
import { useRouter } from "next/navigation";
export function Board({
  items,
  en,
}: {
  items: { id: string; stage: string; note: string; name: string; score: number; skills: string[] }[];
  en: boolean;
}) {
  const router = useRouter();
  const stages = ["new", "talk", "trial", "ACCEPTED", "REJECTED"];
  const names = en
    ? ["New", "Interview", "Trial", "Accepted", "Rejected"]
    : ["Nowe", "Rozmowa", "Zadanie próbne", "Przyjęci", "Odrzuceni"];
  return (
    <div className="mb-6 flex gap-3 overflow-auto pb-4">
      {stages.map((s, i) => (
        <section
          key={s}
          className="min-w-[220px] flex-1 rounded-xl bg-[var(--bc-surface-2)] p-2"
          onDragOver={(e) => {
            if (i < 3) e.preventDefault();
          }}
          onDrop={async (e) => {
            e.preventDefault();
            const id = e.dataTransfer.getData("text/plain"),
              item = items.find((a) => a.id === id);
            if (!item || i >= 3 || stages.indexOf(item.stage) >= 3) return;
            const f = new FormData();
            f.set("note", (document.getElementById("note" + id) as HTMLTextAreaElement)?.value ?? item.note);
            await mark("board", id, s, f);
            router.refresh();
          }}
        >
          <strong className="block p-2">
            {names[i]} · {items.filter((a) => a.stage === s).length}
          </strong>
          {items
            .filter((a) => a.stage === s)
            .map((a) => (
              <div
                key={a.id}
                className="crew-panel mb-2"
                draggable={i < 3}
                onDragStart={(e) => e.dataTransfer.setData("text/plain", a.id)}
              >
                <a href={"#candidate" + a.id}>
                  <strong>{a.name} ↘</strong> · {a.score}%
                </a>
                <p>{a.skills.slice(0, 4).join(" · ")}</p>
                {i < 3 ? (
                  <form
                    action={async (f) => {
                      await mark("board", a.id, String(f.get("stage")), f);
                      router.refresh();
                    }}
                  >
                    <select aria-label={en ? "Stage" : "Etap"} name="stage" defaultValue={s}>
                      {stages.slice(0, 3).map((t, j) => (
                        <option value={t} key={t}>
                          {names[j]}
                        </option>
                      ))}
                    </select>
                    <textarea
                      id={"note" + a.id}
                      name="note"
                      maxLength={800}
                      defaultValue={a.note}
                      placeholder={en ? "Private note" : "Prywatna notatka"}
                    />
                    <button className="crew-alt">{en ? "Save" : "Zapisz"}</button>
                  </form>
                ) : (
                  <p>{a.note}</p>
                )}
              </div>
            ))}
        </section>
      ))}
    </div>
  );
}
