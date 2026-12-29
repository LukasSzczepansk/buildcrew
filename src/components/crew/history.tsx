"use client";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
function read(owner: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem("recent:" + owner) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
export function Recent({ owner, project }: { owner: string; project: string }) {
  useEffect(() => {
    try {
      localStorage.setItem(
        "recent:" + owner,
        JSON.stringify([project, ...read(owner).filter((x) => x !== project)].slice(0, 5)),
      );
    } catch {}
  }, [owner, project]);
  return null;
}
const subscribe = () => () => {};
export function History({
  owner,
  items,
  en,
}: {
  owner: string;
  items: { id: string; name: string }[];
  en: boolean;
}) {
  const ids = useSyncExternalStore(
    subscribe,
    () => read(owner).join(","),
    () => "",
  );
  const list = ids.split(",").flatMap((id) => items.filter((i) => i.id === id));
  return list.length ? (
    <div className="crew-panel grid gap-2">
      <h3>{en ? "Recently viewed" : "Ostatnio oglądane"}</h3>
      {list.map((i) => (
        <Link key={i.id} href={"/projects/" + i.id}>
          {i.name} ↗
        </Link>
      ))}
    </div>
  ) : null;
}
