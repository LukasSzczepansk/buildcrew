"use client";
import { useEffect, useRef, useState } from "react";
import { ExternalLink, Globe, Maximize2, X } from "lucide-react";
import { Art } from "./controls";
import "./site-preview.css";

import { address } from "@/lib/battle-url";
export function SitePreview({
  launch,
  name,
  website,
  cover,
  en,
  tech,
}: {
  launch: string;
  name: string;
  website: string | null;
  cover: string | null;
  en: boolean;
  tech: string[];
}) {
  const link = address(website);
  const show =
    !!link &&
    link.protocol === "https:" &&
    process.env.NEXT_PUBLIC_BATTLE_PREVIEWS !== "off";
  const [live, setLive] = useState(!cover);
  const [expanded, expand] = useState(false);
  const [loaded, ready] = useState(false);
  const [width, resize] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const t = (pl: string, eng: string) => (en ? eng : pl);
  const preview = t("Podgląd strony", "Website preview");
  const open = t("Otwórz stronę", "Open website");
  useEffect(() => {
    const target = box.current;
    if (!target || !live || !show) return;
    const obs = new ResizeObserver(([entry]) =>
      resize(entry.contentRect.width),
    );
    obs.observe(target);
    return () => obs.disconnect();
  }, [show, live]);
  const outbound = link && (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      title={open}
      aria-label={open + " · " + link.hostname}
    >
      <span>{link.hostname}</span>
      <ExternalLink size={14} />
    </a>
  );
  const frame =
    link && show
      ? {
          src: "/api/battle-preview?id=" + encodeURIComponent(launch),
          title: preview + " · " + name,
          referrerPolicy: "no-referrer" as const,
          sandbox: "allow-scripts",
          allow:
            "autoplay 'none'; fullscreen 'none'; clipboard-write 'none'; camera 'none'; microphone 'none'; geolocation 'none'",
        }
      : null;
  return (
    <div className="bc16">
      {frame && live ? (
        <div className="bc16-window">
          <button
            type="button"
            className="bc16-head"
            aria-label={t("Powiększ", "Expand") + " · " + name}
            onClick={() => {
              expand(true);
              modal.current?.showModal();
            }}
          >
            <strong>{name}</strong>
            <Maximize2 size={16} />
          </button>
          <div ref={box} className="bc16-screen">
            {!loaded && (
              <span className="bc16-load">
                {t("Ładowanie strony…", "Loading website…")}
              </span>
            )}
            {width > 0 && (
              <iframe
                {...frame}
                loading="lazy"
                tabIndex={-1}
                aria-hidden="true"
                inert
                onLoad={() => ready(true)}
                style={{
                  width: 1200,
                  height: 900,
                  transform: "scale(" + width / 1200 + ")",
                  opacity: loaded ? 1 : 0,
                }}
              />
            )}
            <button
              type="button"
              aria-label={preview + " · " + name}
              onClick={() => {
                expand(true);
                modal.current?.showModal();
              }}
            />
          </div>
          <dialog
            ref={modal}
            aria-label={preview + " · " + name}
            onClose={() => expand(false)}
          >
            <div className="bc16-tools">
              {outbound}
              <button
                type="button"
                aria-label={t("Zamknij", "Close")}
                onClick={() => modal.current?.close()}
              >
                <X size={20} />
              </button>
            </div>
            {expanded && <iframe {...frame} title={name} />}
          </dialog>
        </div>
      ) : cover ? (
        <Art title={name} en={en} url={"/api/launches/images/" + cover} />
      ) : (
        <div className="bc16-empty">
          <Globe size={26} />
          <h3>{name}</h3>
          <span>
            {tech.slice(0, 3).join(" · ") ||
              t("Brak podglądu", "No preview available")}
          </span>
        </div>
      )}
      {link && (
        <div className="bc16-tools">
          {outbound}
          {cover && frame && (
            <button
              type="button"
              onClick={() => {
                ready(false);
                setLive(!live);
              }}
            >
              {live ? t("Okładka", "Cover") : preview}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
