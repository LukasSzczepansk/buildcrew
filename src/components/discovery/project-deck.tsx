"use client";
import { useState, useRef, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
export function ProjectDeck({ cards, en, people }: { people?:boolean; cards: {id:string; card:ReactNode; href:string}[]; en:boolean }) {
  const [index, setIndex] = useState(0);
  const start = useRef<{x:number;y:number}|null>(null);
  const current = cards[index];
  if (!cards.length) return null;
  if (!current) return <div className="bc-panel p-8 text-center"><h3 className="text-xl font-semibold">{en ? "You're all caught up" : "To już wszystkie propozycje"}</h3><Button className="mt-4" onClick={() => setIndex(0)}><RotateCcw className="h-4 w-4"/>{en ? "Start again" : "Przejrzyj ponownie"}</Button></div>;
  return <div className="mx-auto max-w-lg space-y-4"><div className="flex items-center justify-between text-sm text-[var(--bc-muted)]"><span>{people?(en?"Discover people":"Odkrywaj ludzi"):en ? "Discover projects" : "Odkrywaj projekty"}</span><strong>{index+1} / {cards.length}</strong></div><div className="h-1.5 rounded-full bg-[var(--bc-surface-2)]"><div className="h-full rounded-full bg-[var(--bc-accent-strong)]" style={{width:`${(index+1)/cards.length*100}%`}}/></div><div key={current.id} className="touch-pan-y" onTouchStart={event=>{const t=event.touches[0];start.current={x:t.clientX,y:t.clientY};}} onTouchEnd={event=>{const from=start.current;start.current=null;const t=event.changedTouches[0];if(!from||!t)return;const dx=t.clientX-from.x,dy=t.clientY-from.y;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5){setIndex(i=>dx<0?Math.min(cards.length,i+1):Math.max(0,i-1));}}} onTouchCancel={()=>{start.current=null;}}>{current.card}</div><div className="grid grid-cols-3 gap-2"><Button variant="outline" disabled={index===0} onClick={() => setIndex(i=>i-1)}><ArrowLeft className="h-4 w-4"/>{en ? "Back" : "Wstecz"}</Button><Button asChild><Link href={current.href}>{en ? "Details" : "Szczegóły"}</Link></Button><Button variant="outline" onClick={() => setIndex(i=>i+1)}>{en ? "Next" : "Dalej"}<ArrowRight className="h-4 w-4"/></Button></div><p className="text-center text-xs text-[var(--bc-faint)]">{en ? "Next only skips this card. It does not send an application." : "Dalej tylko pomija kartę. Nie wysyła zgłoszenia."}</p></div>;
}
