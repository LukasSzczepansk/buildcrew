"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ImagePlus, X } from "lucide-react";
import { useState, useTransition, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { enter } from "./actions";

export type Draft = {
  launch: string | null;
  title: string;
  url: string;
  pitch: string;
  about: string;
  hint: string;
  category: string;
  tools: string;
  video: string | null;
  images: { id: string; src: string }[];
};
export type LaunchOption = { id: string } & Pick<Draft, "title" | "url" | "pitch" | "about" | "category" | "tools"> & { cover: string | null };
type Picture = { key: string; src: string; file?: Blob };

const MAX_EXTRA = 4;
const LINK = "\\s*(https?:\\/\\/)?[^\\s\\/]+\\.[^\\s]+\\s*";

/** Shrinks a photo in the browser. Safari cannot write WebP, so JPEG is the fallback. */
async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const write = (type: string, q: number) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, q));
    for (const q of [0.85, 0.7, 0.55, 0.4]) {
      let blob = await write("image/webp", q);
      if (blob?.type !== "image/webp") blob = await write("image/jpeg", q);
      if (blob && blob.size < 700_000) return blob;
    }
    throw new Error("size");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function JoinForm({
  options,
  initial,
  categories,
  username,
  round,
  en,
}: {
  options: LaunchOption[];
  initial: Draft | null;
  categories: (readonly [string, string])[];
  username: string;
  round: number;
  en: boolean;
}) {
  const c = (pl: string, eng: string) => (en ? eng : pl);
  const empty = { launch: "", title: "", url: "", pitch: "", about: "", hint: "", category: "", tools: "", video: "" };
  const [v, set] = useState(() => (initial ? { ...empty, ...initial, launch: initial.launch ?? "", video: initial.video ?? "" } : empty));
  const saved = (initial?.images ?? []).map((x) => ({ key: x.id, src: x.src }));
  const [thumb, setThumb] = useState<Picture | null>(saved[0] ?? null);
  const [extra, setExtra] = useState<Picture[]>(saved.slice(1));
  const [error, setError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, start] = useTransition();
  const launch = options.find((o) => o.id === v.launch);
  const cover = thumb?.src ?? launch?.cover;

  const field = (name: keyof typeof empty) => ({
    name,
    value: v[name],
    onChange: (ev: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set({ ...v, [name]: ev.target.value }),
  });
  function choose(id: string) {
    const o = options.find((x) => x.id === id);
    set(o ? { ...v, launch: id, title: o.title, url: o.url, pitch: o.pitch, about: o.about, category: categories.some(([x]) => x === o.category) ? o.category : "", tools: o.tools } : { ...v, launch: "" });
  }
  async function add(ev: ChangeEvent<HTMLInputElement>, main: boolean) {
    const files = Array.from(ev.target.files ?? []);
    ev.target.value = "";
    setPhotoError("");
    setBusy(true);
    const ready: Picture[] = [];
    for (const file of files.slice(0, main ? 1 : MAX_EXTRA - extra.length)) {
      try {
        const blob = await shrink(file);
        ready.push({ key: crypto.randomUUID(), src: URL.createObjectURL(blob), file: blob });
      } catch {
        setPhotoError(
          c("Nie udało się wczytać pliku ", "Could not read the file ") + file.name + c(". Użyj JPG, PNG lub WebP.", ". Use JPG, PNG or WebP."),
        );
      }
    }
    if (main && ready[0]) setThumb(ready[0]);
    if (!main) setExtra((old) => [...old, ...ready].slice(0, MAX_EXTRA));
    setBusy(false);
  }
  function send(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setError("");
    if (!cover) {
      setPhotoError(c("Dodaj miniaturę. Bez niej nie wyślesz zgłoszenia.", "Add a thumbnail. It is required."));
      document.getElementById("thumb")?.focus();
      return;
    }
    if (!thumb && extra.length) {
      setPhotoError(c("Dodaj też miniaturę, skoro dodajesz własne zdjęcia.", "Add a thumbnail too if you upload your own pictures."));
      document.getElementById("thumb")?.focus();
      return;
    }
    const f = new FormData(ev.currentTarget);
    for (const p of thumb ? [thumb, ...extra] : []) f.append("image", p.file ?? p.key);
    start(async () => {
      let code = "network";
      try {
        const result = await enter(f);
        if (!result) return;
        code = result.error;
      } catch (err) {
        // A redirect after success travels as an exception, let the router have it.
        if (String((err as { digest?: string }).digest).startsWith("NEXT_REDIRECT")) throw err;
      }
      setError(
        {
          link: c("Sprawdź link do projektu i do filmu.", "Check the project and video links."),
          image: c("Nie udało się zapisać zdjęć. Usuń je i dodaj jeszcze raz.", "Could not save the pictures. Remove them and add them again."),
          duplicate: c("Ten projekt albo to konto ma już zgłoszenie.", "This project or account already has an entry."),
          closed: c("Zapisy zostały zamknięte.", "Registration has closed."),
          rate: c("Za dużo prób. Poczekaj kilka minut.", "Too many attempts. Wait a few minutes."),
          network: c("Brak połączenia. Spróbuj jeszcze raz, dane zostały w formularzu.", "No connection. Try again, your data is still here."),
        }[code] ?? c("Nie zapisano. Sprawdź, czy wszystkie pola są wypełnione.", "Not saved. Check that all fields are filled in."),
      );
    });
  }
  const picture = (p: Picture, remove: () => void) => (
    <div className="pic" key={p.key}>
      <img src={p.src} alt="" />
      <button type="button" className="quiet" aria-label={c("Usuń zdjęcie", "Remove picture")} onClick={remove}>
        <X size={16} />
      </button>
    </div>
  );
  const upload = (id: string, text: string, main: boolean) => (
    <label className="upload">
      <input id={id} type="file" accept="image/jpeg,image/png,image/webp" multiple={!main} disabled={busy} onChange={(ev) => add(ev, main)} />
      <ImagePlus size={22} aria-hidden="true" />
      {busy ? c("Przygotowuję…", "Preparing…") : text}
    </label>
  );
  const row = (label: string, control: ReactNode, note?: ReactNode) => (
    <label className="field">
      <b>{label}</b>
      {control}
      {note && <small>{note}</small>}
    </label>
  );

  return (
    <div className="enterGrid">
      <form onSubmit={send}>
        <input type="hidden" name="act" value={initial ? "edit" : "join"} />
        <input type="hidden" name="phase" value="open" />
        <input type="hidden" name="round" value={round} />
        <fieldset>
          <legend>{c("Podstawy", "Basics")}</legend>
          {options.length > 0 ? (
            row(
              c("Skąd wziąć dane?", "Where should the details come from?"),
              <select name="launch" value={v.launch} onChange={(ev) => choose(ev.target.value)}>
                <option value="">{c("Wpiszę sam", "I will type them in")}</option>
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {c("Z mojej Premiery: ", "From my launch: ") + o.title}
                  </option>
                ))}
              </select>,
              launch && c("Nazwa i link pochodzą z Premiery. Resztę możesz zmienić.", "The name and link come from the launch. You can change the rest."),
            )
          ) : (
            <input type="hidden" name="launch" value="" />
          )}
          {row(c("Nazwa projektu", "Project name"), <input required readOnly={!!launch} minLength={2} maxLength={60} autoComplete="off" {...field("title")} />)}
          {row(
            c("Link do projektu", "Project link"),
            <input required readOnly={!!launch} inputMode="url" autoCapitalize="none" maxLength={2048} pattern={LINK} title={c("Wpisz adres, np. mojaaplikacja.pl", "Enter an address, e.g. myapp.com")} placeholder="mojaaplikacja.pl" {...field("url")} />,
            c("Strona, sklep z aplikacjami albo demo. Musi działać bez pytania o dostęp.", "A website, app store page or demo. It must work without asking for access."),
          )}
          {row(
            c("Kategoria", "Category"),
            <select required {...field("category")}>
              <option value="">{c("Wybierz", "Choose")}</option>
              {categories.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>,
          )}
        </fieldset>
        <fieldset>
          <legend>{c("Opis", "Description")}</legend>
          {row(
            c("Krótki opis", "Short description"),
            <input required minLength={10} maxLength={160} placeholder={c("Jedno zdanie: co to jest i dla kogo", "One sentence: what it is and who it is for")} {...field("pitch")} />,
            c("Widać go na karcie projektu i w głosowaniu. ", "Shown on the project card and during voting. ") + v.pitch.length + "/160",
          )}
          {row(
            c("Pełny opis", "Full description"),
            <textarea required minLength={40} maxLength={2500} rows={8} placeholder={c("Jaki problem rozwiązuje? Co już działa? Co Cię wyróżnia?", "What problem does it solve? What already works? What makes it different?")} {...field("about")} />,
            v.about.length + "/2500",
          )}
        </fieldset>
        <fieldset>
          <legend>{c("Zdjęcia", "Pictures")}</legend>
          <div className="field">
            <b>{c("Miniatura", "Thumbnail")}</b>
            <div className="pics main">{thumb ? picture(thumb, () => setThumb(null)) : upload("thumb", launch?.cover ? c("Zmień miniaturę z Premiery", "Replace the launch thumbnail") : c("Wybierz miniaturę", "Choose a thumbnail"), true)}</div>
            <small>{c("Najlepiej poziome zdjęcie 16:9, np. ekran główny. To ono zachęca do kliknięcia.", "A landscape 16:9 picture works best, e.g. the main screen.")}</small>
          </div>
          <div className="field">
            <b>{c("Dodatkowe zdjęcia (opcjonalnie)", "More pictures (optional)")}</b>
            <div className="pics">
              {extra.map((p) => picture(p, () => setExtra(extra.filter((x) => x.key !== p.key))))}
              {extra.length < MAX_EXTRA && upload("extra", c("Dodaj zdjęcia", "Add pictures"), false)}
            </div>
            <small>{c("Do 4 zdjęć, JPG, PNG lub WebP. Duże pliki zmniejszymy sami.", "Up to 4, JPG, PNG or WebP. We shrink large files for you.")}</small>
          </div>
          {photoError && (
            <p className="formError" role="alert">
              {photoError}
            </p>
          )}
        </fieldset>
        <fieldset>
          <legend>{c("Dla głosujących i jury", "For voters and the jury")}</legend>
          {row(
            c("Jak wypróbować? (opcjonalnie)", "How to try it? (optional)"),
            <textarea maxLength={500} rows={3} placeholder={c("np. Kliknij Demo. Konto testowe: demo / demo123", "e.g. Click Demo. Test account: demo / demo123")} {...field("hint")} />,
            c("Ta wskazówka jest publiczna. Podawaj tylko konto testowe, nigdy własne hasło.", "This is public. Only share a test account, never your own password."),
          )}
          {row(c("W czym powstał?", "What is it built with?"), <input required maxLength={150} placeholder={c("np. React, Supabase, Claude", "e.g. React, Supabase, Claude")} {...field("tools")} />)}
          {row(
            c("Film z działania (opcjonalnie)", "Demo video (optional)"),
            <input inputMode="url" autoCapitalize="none" maxLength={2048} pattern={LINK} title={c("Wpisz pełny link do filmu", "Enter the full video link")} placeholder="youtube.com/…" {...field("video")} />,
          )}
        </fieldset>
        <label className="check">
          <input required name="accept" type="checkbox" value="yes" />
          <span>
            {c("To mój projekt i akceptuję", "This is my project and I accept the")}{" "}
            <Link className="under" href="/cup?tab=rules" target="_blank">
              {c("zasady", "rules")}
            </Link>
            {c(". Po zakwalifikowaniu zgłoszenie i mój pseudonim będą widoczne publicznie.", ". Once qualified, the entry and my username will be public.")}
          </span>
        </label>
        {error && (
          <p className="formError" role="alert">
            {error}
          </p>
        )}
        <button disabled={pending || busy}>
          {pending ? c("Wysyłam…", "Sending…") : initial ? c("Zapisz zmiany", "Save changes") : c("Wyślij zgłoszenie", "Submit entry")}
        </button>
        {initial && <small>{c("Po zmianach sprawdzimy projekt jeszcze raz.", "We will review the project again after changes.")}</small>}
      </form>
      <aside>
        <b>{c("Tak zobaczą to inni", "How others will see it")}</b>
        <article>
          {cover ? <div className="cover" style={{ backgroundImage: `url("${cover}")` }} /> : <div className="cover mono bc-c1">{(v.title || "?").slice(0, 2)}</div>}
          <small>{[username && "@" + username, v.tools].filter(Boolean).join(" · ")}</small>
          <h3>{v.title || c("Nazwa projektu", "Project name")}</h3>
          <p>{v.pitch || c("Tu pojawi się krótki opis.", "Your short description goes here.")}</p>
        </article>
      </aside>
    </div>
  );
}
