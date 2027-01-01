"use client";
import { useState } from "react";
import Link from "next/link";
const fields = [
  ["Kogo szukasz?", "osoby od frontendu"],
  ["Co tworzysz?", "aplikację do nauki słówek"],
  ["Co już działa?", "Mam prototyp w Figmie"],
  ["Pierwsze zadanie", "wdrożenie ekranu powtórek w React"],
  ["Wynagrodzenie i czas", "400 zł za ekran, termin do ustalenia"],
  ["Jak się zgłosić?", "Napisz do mnie i podeślij przykład swojej pracy"],
];
export default function Generator() {
  const [values,setValues] = useState(fields.map(()=>""));
  const [status,setStatus] = useState("");
  const [role,project,stage,task,pay,contact] = values.map(v=>v.trim().replace(/[.]+$/,""));
  const ready = !!(role && project && task && pay && contact);
  const text = [
    "Szukam " + (role || "[kogo?]") + " do współpracy!",
    "Tworzę " + (project || "[co?]") + "." + (stage ? " " + stage + "." : ""),
    "Pierwsze zadanie: " + (task || "[zakres]") + ".",
    "Warunki: " + (pay || "[wynagrodzenie i czas]") + ".",
    (contact || "[jak się zgłosić?]") + ".",
  ].join("\n\n");
  async function copy(){
    try { await navigator.clipboard.writeText(text); }
    catch { setStatus("Zaznacz tekst w podglądzie i skopiuj go ręcznie."); return; }
    setStatus("Skopiowano ogłoszenie.");
    try {
      if(localStorage.getItem("buildcrew-analytics-consent")==="granted") window.gtag?.("event","recruitment_copy");
    } catch {}
  }
  return <div className="mt-9 grid items-start gap-8 md:grid-cols-2">
    <div className="grid gap-4">{fields.map(([label,example],i)=>
      <label key={label} className="grid gap-1.5 text-sm font-medium">{label}{i===2?" (opcjonalnie)":""}
        <input maxLength={300} value={values[i]} placeholder={example} className="w-full rounded-xl border border-[var(--bc-line)] bg-transparent p-3 font-normal"
          onChange={e=>{setStatus("");setValues(values.map((v,j)=>i===j?e.target.value:v));}}/>
      </label>)}</div>
    <section className="dark bc-bottle rounded-[20px] rounded-br-[72px] p-6 text-white sm:p-8">
      <h2 className="mb-6 text-xl font-semibold text-[#c0f55d]">Podgląd ogłoszenia</h2>
      <p className="whitespace-pre-line leading-6 [overflow-wrap:anywhere]">{text}</p>
      <button type="button" disabled={!ready} onClick={copy} className="mt-7 rounded-full bg-[#c0f55d] px-5 py-3 font-semibold text-black disabled:opacity-50">Kopiuj tekst</button>
      <p role="status" className="mt-3 text-sm text-neutral-300">{status || (!ready ? "Uzupełnij pola oznaczone w podglądzie nawiasami." : "")}</p>
      <Link className="mt-5 block border-t border-white/20 pt-5 text-sm underline" href="/signup">Załóż konto i dodaj projekt na Buildcreww</Link>
    </section>
  </div>;
}
