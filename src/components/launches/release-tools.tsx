"use client";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Bell,
  Share2,
  Rows3,
  LayoutGrid,
  Layers,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { signal } from "@/server/actions/launches";

function measure(id: string, kind: "view" | "click") {
  try {
    if (localStorage.getItem("buildcrew-analytics-consent") === "granted")
      void signal(id, kind).catch(() => {});
  } catch {}
}
export function VisitProduct({
  id,
  url,
  en,
  track,
}: {
  id: string;
  url: string;
  en: boolean;
  track: boolean;
}) {
  return (
    <a
      className="lr-go"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        if (track) measure(id, "click");
      }}
    >
      {en ? "Open product" : "Otwórz produkt"} <ExternalLink size={14} />
    </a>
  );
}
export function Tools({
  id,
  en,
  slug,
  saved,
  following,
  logged,
  detail = false,
}: {
  id: string;
  en: boolean;
  slug: string;
  saved: boolean;
  following: boolean;
  logged: boolean;
  detail?: boolean;
}) {
  const router = useRouter(),
    [busy, start] = useTransition(),
    path = "/launches/" + slug;
  const seen = useRef("");
  useEffect(() => {
    if (!detail || !logged) return;
    function visit() {
      if (document.visibilityState === "visible" && seen.current !== id) {
        try {
          if (
            localStorage.getItem("buildcrew-analytics-consent") === "granted"
          ) {
            seen.current = id;
            measure(id, "view");
          }
        } catch {}
      }
    }
    visit();
    document.addEventListener("visibilitychange", visit);
    window.addEventListener("buildcrew:analytics-consent-change", visit);
    return () => {
      document.removeEventListener("visibilitychange", visit);
      window.removeEventListener("buildcrew:analytics-consent-change", visit);
    };
  }, [detail, logged, id]);
  function control(
    kind: "save" | "follow",
    on: boolean,
    label: string,
    icon: ReactNode,
  ) {
    return logged ? (
      <button
        type="button"
        className="lr-icon"
        title={label}
        aria-label={label}
        aria-pressed={on}
        disabled={busy}
        onClick={() =>
          start(async () => {
            if (await signal(id, kind, !on).catch(() => false)) {
              router.refresh();
              toast.success(en ? "Updated" : "Zaktualizowano");
            } else toast.error(en ? "Try again" : "Spróbuj ponownie");
          })
        }
      >
        {icon}
        {detail && label}
      </button>
    ) : (
      <Link
        className="lr-icon"
        aria-label={label}
        title={label}
        href={"/login?next=" + encodeURIComponent(path)}
      >
        {icon}
        {detail && label}
      </Link>
    );
  }
  const share = en ? "Share" : "Udostępnij";
  return (
    <div className="flex flex-wrap gap-1">
      {control(
        "save",
        saved,
        saved ? (en ? "Saved" : "Zapisano") : en ? "Save" : "Zapisz",
        <Bookmark size={16} fill={saved ? "currentColor" : "none"} />,
      )}
      {control(
        "follow",
        following,
        following
          ? en
            ? "Following"
            : "Obserwujesz"
          : en
            ? "Follow"
            : "Obserwuj",
        <Bell size={16} fill={following ? "currentColor" : "none"} />,
      )}
      <button
        type="button"
        className="lr-icon"
        title={share}
        aria-label={share}
        onClick={async () => {
          const url = location.origin + path;
          try {
            await navigator.clipboard.writeText(url);
            toast.success(en ? "Link copied" : "Skopiowano link");
          } catch {
            window.prompt(share, url);
          }
        }}
      >
        <Share2 size={16} />
        {detail && share}
      </button>
    </div>
  );
}
export function Views({ en, cards }: { en: boolean; cards: ReactNode[] }) {
  const [mode, set] = useState(0),
    [index, move] = useState(0),
    pos = useRef(0);
  useEffect(() => {
    try {
      const m = Number(localStorage.getItem("bc:premieres"));
      if ([0, 1, 2].includes(m)) set(m);
    } catch {}
  }, []);
  const i = Math.min(index, cards.length - 1);
  const shift = (n: number) =>
    move(Math.min(cards.length - 1, Math.max(0, i + n)));
  return (
    <>
      <div className="lr-modes">
        {[Rows3, LayoutGrid, Layers].map((Icon, n) => (
          <button
            key={n}
            type="button"
            aria-pressed={mode === n}
            onClick={() => {
              set(n);
              try {
                localStorage.setItem("bc:premieres", String(n));
              } catch {}
            }}
          >
            <Icon size={15} />
            {
              (en
                ? ["List", "Grid", "Discover"]
                : ["Lista", "Kafelki", "Odkrywaj"])[n]
            }
          </button>
        ))}
      </div>
      {mode === 2 ? (
        <div
          className="lr-deck"
          onTouchStart={(e) => (pos.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const delta = e.changedTouches[0].clientX - pos.current;
            if (Math.abs(delta) > 75) shift(delta < 0 ? 1 : -1);
          }}
        >
          {cards[i]}
          <div className="mt-4 flex items-center justify-between">
            <button
              className="lr-icon"
              disabled={!i}
              aria-label={en ? "Back" : "Wstecz"}
              onClick={() => shift(-1)}
            >
              <ChevronLeft />
            </button>
            {i + 1} / {cards.length}
            <button
              className="lr-icon"
              aria-label={en ? "Next" : "Dalej"}
              disabled={i === cards.length - 1}
              onClick={() => shift(1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      ) : (
        <div className={mode ? "lr-grid" : "lr-list"}>{cards}</div>
      )}
    </>
  );
}
