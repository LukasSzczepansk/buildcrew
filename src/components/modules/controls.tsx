"use client";
import { useState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { Clock3, Maximize2, X } from "lucide-react";
export function Submit({
  children,
  secondary = false,
  confirmText,
}: {
  children: React.ReactNode;
  secondary?: boolean;
  confirmText?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={secondary ? "m14-secondary" : "m14-primary"}
      disabled={pending}
      onClick={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {pending ? "…" : children}
    </button>
  );
}
export function Countdown({ seconds, en }: { seconds: number; en: boolean }) {
  const [left, time] = useState(seconds),
    router = useRouter();
  useEffect(() => {
    const end = Date.now() + seconds * 1000;
    time(seconds);
    const handle = setInterval(() => {
      const n = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      time(n);
      if (!n) {
        clearInterval(handle);
        router.refresh();
      }
    }, 1000);
    return () => clearInterval(handle);
  }, [seconds, router]);
  return (
    <span className="inline-flex items-center gap-2 text-sm tabular-nums">
      <Clock3 size={16} />
      {en ? "Time left" : "Pozostało"}{" "}
      {[Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60]
        .map((n) => String(n).padStart(2, "0"))
        .join(":")}
    </span>
  );
}
export function Art({
  url,
  title,
  en,
}: {
  url: string;
  title: string;
  en: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className="m14-art"
        onClick={() => dialog.current?.showModal()}
      >
        <span>
          {title}
          <Maximize2 size={16} />
        </span>
        <img src={url} alt={title} />
      </button>
      <dialog
        className="m14-dialog"
        ref={dialog}
        onClick={() => dialog.current?.close()}
      >
        <button autoFocus aria-label={en ? "Close" : "Zamknij"}>
          <X />
        </button>
        <img src={url} alt={title} />
      </dialog>
    </>
  );
}
