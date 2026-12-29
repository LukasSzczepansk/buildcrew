"use client";
import {
  useEffect,
  useState,
  useRef,
  useTransition,
  createContext,
  useContext,
} from "react";
import { Bookmark, Heart } from "lucide-react";
import { useCopy } from "@/components/i18n/locale-provider";
import { saveStudio, studioView } from "@/server/actions/studio";
import type { SaveKind } from "@/lib/studio";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
const Saved = createContext<string[]>([]);
export function LibraryState({
  items,
  children,
}: {
  items: string[];
  children: React.ReactNode;
}) {
  return <Saved.Provider value={items}>{children}</Saved.Provider>;
}
export function Mark({ kind, target }: { kind: SaveKind; target: string }) {
  const c = useCopy(),
    router = useRouter(),
    saved = useContext(Saved).includes(kind + ":" + target);
  const [pending, start] = useTransition();
  const Icon = kind === "like" ? Heart : Bookmark;
  const label =
      kind === "like"
        ? saved
          ? c("Cofnij", "Undo")
          : c("Chcę współpracować", "Interested")
        : saved
          ? c("Zapisano", "Saved")
          : c("Zapisz", "Save");
  return (
    <button
      type="button"
      className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium aria-pressed:bg-[var(--bc-accent-soft)] disabled:opacity-50"
      aria-label={label}
      title={label}
      aria-pressed={saved}
      disabled={pending}
      onClick={() =>
        start(async () => {
          try {
            await saveStudio(kind, target, !saved);
            router.refresh();
          } catch {
            toast.error(
              c(
                "Nie udało się zapisać. Spróbuj ponownie.",
                "Could not save. Try again.",
              ),
            );
          }
        })
      }
    >
      <Icon size={15} fill={saved ? "currentColor" : "none"} />
      {pending ? "..." : label}
    </button>
  );
}
export function Visit({
  kind,
  target,
}: {
  kind: "projectView" | "profileView";
  target: string;
}) {
  const last = useRef("");
  useEffect(() => {
    function send() {
      if (
        last.current !== target &&
        localStorage.getItem("buildcrew-analytics-consent") === "granted"
      ) {
        last.current = target;
        void studioView(kind, target).catch(() => {});
      }
    }
    try {
      send();
    } catch {}
    window.addEventListener("buildcrew:analytics-consent-change", send);
    return () =>
      window.removeEventListener("buildcrew:analytics-consent-change", send);
  }, [kind, target]);
  return null;
}
export function PrintProfile() {
  const c = useCopy();
  return (
    <button
      className="rounded-xl border px-3 py-2 text-sm print:hidden"
      onClick={() => window.print()}
    >
      {c("Drukuj / PDF", "Print / PDF")}
    </button>
  );
}
