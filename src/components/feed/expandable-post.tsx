"use client";
import { useState } from "react";
export function ExpandablePost({body,en}:{body:string;en:boolean}) {
 const [open,setOpen]=useState(false);
 const long=body.length>360;
 return <div className="mt-2"><p className="whitespace-pre-wrap break-words text-[15px] leading-6 text-[var(--bc-ink)]">{long&&!open?`${body.slice(0,360).trimEnd()}…`:body}</p>{long?<button type="button" className="mt-2 text-xs font-semibold text-[var(--bc-accent-ink)] hover:underline" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?(en?"Show less":"Zwiń"):(en?"Read more":"Czytaj więcej")}</button>:null}</div>;
}
