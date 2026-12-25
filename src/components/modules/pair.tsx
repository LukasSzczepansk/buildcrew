"use client";
import { useState } from "react";
import { Submit } from "./controls";
import { duelAction } from "@/server/actions/modules";
type Entry = {
  id: string;
  creator_id: string;
  project_id: string | null;
  title: string;
  tagline: string;
};
export function Pair({
  items,
  first,
  en,
}: {
  items: Entry[];
  first: string;
  en: boolean;
}) {
  const [left, setLeft] = useState(first),
    [right, setRight] = useState("");
  const a = items.find((x) => x.id === left) ?? items[0];
  const options = items.filter(
    (x) =>
      a.creator_id !== x.creator_id &&
      (!a.project_id || a.project_id !== x.project_id),
  );
  const b = options.find((x) => x.id === right) ?? options[0];
  return (
    <form className="m14-panel m14-form" action={duelAction}>
      <input type="hidden" name="op" value="new" />
      <h2>{en ? "Compare two launches" : "Porównaj dwie premiery"}</h2>
      <p>
        {en
          ? "Choose projects from different creators. Voting lasts 24 hours. An existing pair opens its battle."
          : "Wybierz projekty różnych autorów. Głosowanie trwa 24 godziny. Jeśli para już rywalizowała, zobaczysz jej pojedynek."}
      </p>
      <div className="grid gap-5 sm:grid-cols-2">
        {[a, b].map((item, i) => (
          <label key={i} className="min-w-0">
            {(en ? "Project " : "Projekt ") + (i ? "B" : "A")}
            <select
              className="w-full min-w-0"
              name={i ? "b" : "a"}
              value={item?.id ?? ""}
              required
              onChange={(e) =>
                i ? setRight(e.target.value) : setLeft(e.target.value)
              }
            >
              {(i ? options : items).map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title}
                </option>
              ))}
            </select>
            <span className="text-sm font-normal break-words">
              {item?.tagline ??
                (en
                  ? "No eligible opponent"
                  : "Brak drugiej premiery innego autora")}
            </span>
          </label>
        ))}
      </div>
      {b && <Submit>{en ? "Open battle" : "Otwórz pojedynek"}</Submit>}
    </form>
  );
}
