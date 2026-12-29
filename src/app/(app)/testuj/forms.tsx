"use client";
import Image from "next/image";
import { useEffect } from "react";
import { useState, useTransition, type ReactNode } from "react";
import { submitTest } from "./actions";

export function TestForm({
  en,
  op,
  id = "",
  label,
  children,
}: {
  en: boolean;
  op: string;
  id?: string;
  label: string;
  children?: ReactNode;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const messages: Record<string, string> = {
    noCover: en
      ? "No usable image found. Upload a file."
      : "Nie udało się pobrać okładki. Wybierz plik z urządzenia.",
    invalid: en
      ? "Check the URL, fields and question limits."
      : "Sprawdź adres, pola i limit pytań.",
    busy: en
      ? "No free slots, a previous review or an existing exchange."
      : "Brak wolnych miejsc, wcześniejsza opinia lub istniejąca wymiana.",
    expired: en
      ? "Deadline passed or status changed. Refresh the page."
      : "Minął termin lub zmienił się status. Odśwież stronę.",
    closed: en ? "This round has ended." : "Ta runda już się zakończyła.",
    duplicate:
      op === "new"
        ? en
          ? "Use a new version for this URL."
          : "Ten adres ma już taką wersję. Podaj nową."
        : en
          ? "Already reviewed."
          : "Ta wersja ma już Twoją opinię.",
    image: en
      ? "Use JPG, PNG or WebP up to 3 MB and 16 MP."
      : "Wybierz JPG, PNG lub WebP do 3 MB i 16 MP.",
    rate: en ? "Try again later." : "Spróbuj ponownie później.",
    error: en
      ? "Failed to save. Try again."
      : "Nie udało się zapisać. Spróbuj ponownie.",
  };
  return (
    <form
      className="tx-form"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        if (
          Number(
            ((data.get("image") ?? data.get("cover")) as File | null)?.size,
          ) > 3000000
        ) {
          setError("image");
          return;
        }
        setError("");
        start(async () => {
          setError(await submitTest(data));
        });
      }}
    >
      <input type="hidden" name="op" value={op} />
      <input type="hidden" name="id" value={id} />
      {children}
      {error && (
        <p role="alert" className="text-red-600">
          {messages[error] || messages.error}
        </p>
      )}
      <button
        disabled={pending}
        className={
          op === "decline" ||
          op === "cancel" ||
          op === "close" ||
          op === "helpful"
            ? "tx-secondary"
            : "tx-primary"
        }
      >
        {pending ? "…" : label}
      </button>
    </form>
  );
}

type Project = { id: string; name: string; demo_url: string | null };
export function NewRound({
  en,
  projects,
  seed,
}: {
  en: boolean;
  projects: Project[];
  seed?: {
    project: string | null;
    title: string;
    url: string;
    kind: string;
    brief: string;
    questions: string[];
  };
}) {
  const [project, select] = useState(
    projects.find((x) => x.id === seed?.project),
  );
  return (
    <TestForm en={en} op="new" label={en ? "Publish test" : "Opublikuj test"}>
      <label>
        {en ? "Project" : "Projekt"}
        <select
          name="project"
          value={project?.id ?? ""}
          onChange={(e) =>
            select(projects.find((p) => p.id === e.target.value))
          }
        >
          <option value="">
            {en
              ? "New project for testing only"
              : "Nowy projekt tylko do testów"}
          </option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      {!project && (
        <label>
          {en ? "Name" : "Nazwa"}
          <input
            name="title"
            defaultValue={seed?.title}
            required
            minLength={2}
            maxLength={120}
          />
        </label>
      )}
      <label>
        {en ? "Public link" : "Publiczny link"}
        <input
          key={project?.id || "custom"}
          name="url"
          type="url"
          required
          maxLength={1000}
          placeholder="https://"
          defaultValue={
            seed && project?.id === (seed.project ?? undefined)
              ? seed.url
              : (project?.demo_url ?? "")
          }
        />
      </label>
      <CoverField en={en} fresh />
      <div className="grid gap-3 sm:grid-cols-3">
        <label>
          {en ? "Type" : "Rodzaj"}
          <select name="kind" defaultValue={seed?.kind}>
            <option value="web">{en ? "Website" : "Strona"}</option>
            <option value="game">{en ? "Game" : "Gra"}</option>
            <option value="mobile">
              {en ? "Mobile app" : "Aplikacja mobilna"}
            </option>
            <option value="other">{en ? "Other" : "Inne"}</option>
          </select>
        </label>
        <label>
          {en ? "Version" : "Wersja"}
          <input
            name="version"
            required
            maxLength={32}
            defaultValue={seed ? "" : "1.0"}
            placeholder="1.1"
          />
        </label>
        <label>
          {en ? "Reviews" : "Liczba opinii"}
          <input
            name="goal"
            type="number"
            min={1}
            max={50}
            required
            defaultValue={1}
          />
        </label>
      </div>
      <label>
        {en ? "Test focus" : "Zakres testu"}
        <select name="focus">
          <option value="">
            {en ? "Custom instructions" : "Własne instrukcje"}
          </option>
          {[
            ["Funkcjonalność", "Features"],
            ["Wygląd i obsługa", "Design and usability"],
            ["Błędy", "Bug hunting"],
            ["Pomysł biznesowy", "Business idea"],
            ["Grywalność", "Gameplay"],
            ["Wersja mobilna", "Mobile experience"],
            ["Pierwsze wrażenie", "First impression"],
            ["Nagranie ekranu", "Screen recording"],
          ].map(([pl, eng]) => (
            <option key={pl} value={en ? eng : pl}>
              {en ? eng : pl}
            </option>
          ))}
        </select>
      </label>
      <label>
        {en ? "What should people test?" : "Co trzeba sprawdzić?"}
        <textarea
          required
          minLength={10}
          maxLength={2000}
          name="brief"
          rows={4}
          defaultValue={seed?.brief}
          placeholder={
            en
              ? "Describe the steps and expected result."
              : "Opisz zadanie i oczekiwany efekt."
          }
        />
      </label>
      <label>
        {en
          ? "Optional questions, one per line (max 5, 200 characters each)"
          : "Dodatkowe pytania, każde w osobnym wierszu (do 5 po 200 znaków)"}
        <textarea
          name="questions"
          rows={3}
          defaultValue={seed?.questions.join("\n")}
        />
      </label>
    </TestForm>
  );
}

export function CoverField({
  en,
  fresh = false,
}: {
  en: boolean;
  fresh?: boolean;
}) {
  const [preview, set] = useState("");
  const [bad, invalid] = useState(false);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  return (
    <div className="grid gap-2">
      <label>
        {en
          ? "Cover image · JPG, PNG or WebP up to 3 MB"
          : "Okładka · JPG, PNG lub WebP do 3 MB"}
        <input
          name="cover"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          required={!fresh}
          onChange={(e) => {
            const f = e.target.files?.[0];
            const err =
              !!f &&
              (f.size > 3000000 ||
                !["image/png", "image/jpeg", "image/webp"].includes(f.type));
            invalid(err);
            set(f && !err ? URL.createObjectURL(f) : "");
          }}
        />
      </label>
      {bad && (
        <span role="alert">
          {en
            ? "Check the size and format."
            : "Sprawdź rozmiar i format pliku."}
        </span>
      )}
      {preview && (
        <Image
          unoptimized
          width={600}
          height={315}
          className="tx-cover"
          src={preview}
          alt={en ? "Preview" : "Podgląd"}
        />
      )}
      {fresh && !preview && (
        <label className="tx-auto">
          <input type="checkbox" name="automatic" defaultChecked />
          {en
            ? "If no file is selected, try the site's share image."
            : "Jeśli nie wybiorę pliku, pobierz grafikę do udostępniania ze strony."}
        </label>
      )}
    </div>
  );
}
