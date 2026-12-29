"use client";
import { useState } from "react";
import {
  empty,
  termsText,
  termSchema,
  modes,
  names,
  notice,
  paid,
  type Terms,
  type Prefs,
} from "@/lib/terms";
import { editPrefs, editTerms } from "@/server/actions/crew";
export function TermsEditor({
  terms: t,
  update,
  en,
}: {
  terms: Terms;
  update: (v: Terms) => void;
  en: boolean;
}) {
  return (
    <div className="crew-panel mb-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          {en ? "Compensation" : "Wynagrodzenie"}
          <select
            name="mode"
            value={t.mode}
            onChange={(e) => update({ ...empty, hours: t.hours, mode: e.target.value as Terms["mode"] })}
          >
            {modes.map((m, i) => (
              <option key={m} value={m}>
                {names(en)[i]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {en ? "Availability" : "Dostępność"}
          <select
            name="hours"
            value={t.hours}
            onChange={(e) => update({ ...t, hours: e.target.value as Terms["hours"] })}
          >
            <option value="">{en ? "Same as project" : "Jak w projekcie"}</option>
            {["1-2", "3-5", "5-10", "10+"].map((h) => (
              <option key={h} value={h}>
                {h} {en ? "h/week" : "h/tydz."}
              </option>
            ))}
          </select>
        </label>
        {!["free", "flex"].includes(t.mode) &&
          (["min", "max"] as const).map((k) => (
            <label key={k}>
              {k === "min" ? (en ? "Amount from" : "Kwota od") : en ? "Up to (optional)" : "Do (opcjonalnie)"}{" "}
              · {paid(t.mode) ? "PLN" : "%"}
              <input
                name={k}
                type="number"
                step=".01"
                min=".01"
                max={paid(t.mode) ? 1e9 : 100}
                value={t[k] || ""}
                onChange={(e) => update({ ...t, [k]: Number(e.target.value) })}
              />
            </label>
          ))}
      </div>
      {!termSchema.safeParse(t).success && (
        <p role="alert">{en ? "Enter a valid range" : "Wpisz poprawny zakres"}</p>
      )}
      <small>{notice(en)}</small>
    </div>
  );
}
export function ChangeTerms({ id, initial, en }: { id: string; initial: Terms | null; en: boolean }) {
  const [t, set] = useState(initial ?? empty);
  return (
    <details>
      <summary>
        {en ? "Edit" : "Zmień"} · {termsText(initial, en)}
      </summary>
      <form action={editTerms.bind(null, id)}>
        <TermsEditor terms={t} update={set} en={en} />
        <button className="crew-btn" disabled={!termSchema.safeParse(t).success}>
          {en ? "Save" : "Zapisz"}
        </button>
      </form>
    </details>
  );
}
export function Preferences({ p, en }: { p: Prefs | null; en: boolean }) {
  const [saved, set] = useState(false);
  return (
    <details className="crew-panel mb-5" open={!p}>
      <summary>{en ? "Availability, rates and listing" : "Dostępność, stawki i ogłoszenie"}</summary>
      <form
        className="mt-4 grid gap-3"
        action={async (f) => {
          await editPrefs(f);
          set(true);
        }}
        onChange={() => set(false)}
      >
        <div className="flex flex-wrap gap-4">
          {modes.map((m, i) => (
            <label key={m}>
              <input name="modes" type="checkbox" value={m} defaultChecked={p?.modes.includes(m)} />{" "}
              {names(en)[i]}
            </label>
          ))}
        </div>
        <label>
          {en ? "Minimum PLN/h" : "Minimum PLN/h"}
          <input name="rate" type="number" step=".01" min="0" max="10000000" defaultValue={p?.rate || ""} />
        </label>
        <label>
          {en ? "Looking for a project · visible to members" : "Szukam projektu · widoczne dla użytkowników"}
          <textarea name="ad" maxLength={350} defaultValue={p?.ad} />
        </label>
        <button className="crew-btn">{saved ? (en ? "Saved" : "Zapisano") : en ? "Save" : "Zapisz"}</button>
      </form>
    </details>
  );
}
