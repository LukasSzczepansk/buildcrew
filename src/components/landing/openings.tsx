"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Monogram, Seats } from "@/components/blocks";
import s from "./home.module.css";

export type Opening = {
  id: string;
  name: string;
  tagline: string;
  stage: string;
  team: number;
  roles: { title: string; kind: string; terms: string; id: string }[];
};
export function Openings({ items, en }: { items: Opening[]; en: boolean }) {
  const [filter, setFilter] = useState("all");
  const [count, show] = useState(4);
  const choices = en
    ? ["All", "Paid", "Unpaid", "Equity & revenue"]
    : ["Wszystkie", "Płatne", "Bezpłatne", "Udziały i przychody"];
  const rows = items
    .map((p) => ({
      ...p,
      roles: p.roles.filter((r) => filter === "all" || r.kind === filter),
    }))
    .filter((p) => p.roles.length);
  return (
    <>
      <div className={s.filters}>
        {["all", "paid", "free", "share"].map((k, i) => (
          <button
            key={k}
            type="button"
            aria-pressed={filter === k}
            onClick={() => {
              setFilter(k);
              show(4);
            }}
          >
            {choices[i]}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {rows.slice(0, count).map((p) => (
          <Link
            className={s.row}
            key={p.id}
            href={"/p/" + p.id + "?share=role&role=" + p.roles[0].id}
          >
            <Monogram name={p.name} className={s.monogram} />
            <div>
              <h3>{p.name}</h3>
              <p>{p.tagline}</p>
              <small>{p.stage}</small>
            </div>
            <div className={s.role}>
              <strong>
                {p.roles[0].title}
                {p.roles.length > 1 ? " +" + (p.roles.length - 1) : ""}
              </strong>
              <p>{p.roles[0].terms}</p>
            </div>
            <Seats
              taken={p.team}
              open={p.roles.length}
              label={en ? `In the team: ${p.team}, open roles: ${p.roles.length}` : `W zespole: ${p.team}, wolne role: ${p.roles.length}`}
            />
            <ArrowUpRight size={21} />
          </Link>
        ))}
        {!rows.length && (
          <div className={s.empty}>
            {en
              ? "No matching roles in the latest projects."
              : "W najnowszych projektach nie ma teraz takich ról."}{" "}
            <Link href="/signup?next=/projects/new">
              {en ? "Post a project" : "Dodaj projekt"} ↗
            </Link>
          </div>
        )}
      </div>
      {count < rows.length && (
        <button
          type="button"
          className={s.more}
          onClick={() => show((n) => n + 4)}
        >
          {en ? "Show more" : "Pokaż więcej"}
        </button>
      )}
    </>
  );
}
