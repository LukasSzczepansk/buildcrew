"use client";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import type { Game } from "./engine";
export function Send({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <button disabled={pending}>{pending ? "…" : label}</button>;
}
export function Timer({ end, en }: { end: number; en: boolean }) {
  const [left, set] = useState<number>();
  useEffect(() => {
    const tick = () => set(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [end]);
  return (
    <strong aria-live="off">
      {left === undefined
        ? "…"
        : left
          ? [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60]
              .map((x) => String(x).padStart(2, "0"))
              .join(":")
          : en
            ? "Voting closed"
            : "Głosowanie zakończone"}
    </strong>
  );
}
export function Picks({
  games,
  names,
  initial,
  en,
}: {
  games: Game[];
  names: Record<number, string>;
  initial: Record<number, number>;
  en: boolean;
}) {
  const [selected, set] = useState(initial);
  const queue: number[] = [];
  return (
    <>
      <div className="cupGrid">
        {games.map((g) => {
          const a = g.a ?? queue.shift()!,
            b = g.b ?? queue.shift()!;
          const choice = [a, b].includes(selected[g.id]) ? selected[g.id] : 0;
          queue.push(choice);
          return (
            <label key={g.id}>
              #{g.id} · {2 ** (g.round - 1)} {en ? "pts" : "pkt"}
              <select
                name={"p" + g.id}
                required
                value={choice || ""}
                onChange={(ev) =>
                  set({ ...selected, [g.id]: Number(ev.target.value) })
                }
              >
                <option value="">
                  {a && b
                    ? en
                      ? "Choose"
                      : "Wybierz"
                    : en
                      ? "Pick previous winners"
                      : "Uzupełnij poprzednie pary"}
                </option>
                {a > 0 &&
                  b > 0 &&
                  [a, b].map((x) => (
                    <option key={x} value={x}>
                      {names[x]}
                    </option>
                  ))}
              </select>
            </label>
          );
        })}
      </div>
      <Send label={en ? "Save bracket" : "Zapisz drabinkę"} />
    </>
  );
}
export function Share({
  title,
  subtitle,
  en,
}: {
  title: string;
  subtitle: string;
  en: boolean;
}) {
  const [note, set] = useState("");
  async function poster(w: number, h: number) {
    await document.fonts.load("800 84px Gabarito", title).catch(() => null);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#0f3d2e";
    c.fillRect(0, 0, w, h);
    // Four blocks of the logo in the corner, the same shapes as on the site.
    const b = w * 0.085,
      gap = b * 0.1;
    [
      ["#c0f55d", [0.14, 0.14, 0.42, 0.14]],
      ["#c7b5ff", [0.14, 0.14, 0.42, 0.42]],
      ["#ffbd8b", [0.14, 0.14, 0.14, 0.42]],
      ["#a5dcf5", [0.14, 0.42, 0.14, 0.14]],
    ].forEach(([color, radii], i) => {
      c.fillStyle = color as string;
      c.beginPath();
      c.roundRect(
        w * 0.925 - 2 * b - gap + (i % 2) * (b + gap),
        h * 0.07 + Math.floor(i / 2) * (b + gap),
        b,
        b,
        (radii as number[]).map((r) => r * b),
      );
      c.fill();
    });
    function line(t: string, y: number, s: number, color = "#c0f55d") {
      c.font = "800 " + s + "px Gabarito, Arial, sans-serif";
      c.fillStyle = color;
      c.fillText(t, w * 0.075, y * h, w * 0.85);
    }
    line("Buildcreww Cup 2027", 0.16, 44);
    line(subtitle, 0.37, 45);
    const parts = title.split(" vs ");
    parts.forEach((v, i) =>
      line((i ? "vs  " : "") + v, 0.53 + i * 0.15, 84, "white"),
    );
    line("buildcreww.pl" + location.pathname, 0.91, 36);
    const a = document.createElement("a");
    a.download = "Cup2027-" + w + "x" + h + ".png";
    a.href = canvas.toDataURL();
    a.click();
  }
  return (
    <div className="cupRow">
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(
              location.origin + location.pathname,
            );
            set(en ? "Copied" : "Skopiowano");
          } catch {
            set(location.origin + location.pathname);
          }
        }}
      >
        {en ? "Copy link" : "Kopiuj link"}
      </button>
      {[
        [1080, 1920],
        [1080, 1080],
        [1200, 630],
      ].map(([w, h]) => (
        <button
          type="button"
          className="quiet"
          key={h}
          onClick={() => poster(w, h)}
        >
          PNG {w}×{h}
        </button>
      ))}
      <small role="status">{note}</small>
    </div>
  );
}

import Script from "next/script";
import { useRef } from "react";
export function Challenge() {
  const el = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const sitekey = process.env.NEXT_PUBLIC_CUP_TURNSTILE_KEY;
  useEffect(() => {
    const api = (
      window as Window & {
        turnstile?: {
          render: (el: HTMLElement, options: Record<string, string>) => string;
          remove: (id: string) => void;
        };
      }
    ).turnstile;
    if (!ready || !el.current || !sitekey || !api) return;
    const id = api.render(el.current, {
      sitekey,
      action: "cup_vote",
      size: "compact",
    });
    return () => api.remove(id);
  }, [ready, sitekey]);
  return sitekey ? (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
      />
      <div ref={el} />
    </>
  ) : null;
}
