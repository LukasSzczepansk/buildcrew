import Link from "next/link";
import { Bookmark, ArrowUpRight, Users, Clock3 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { termsText, names, modes, type Prefs } from "@/lib/terms";
import { labelsFor } from "@/lib/constants-i18n";
import { mark } from "@/server/actions/crew";
import type { listProjects } from "@/server/data/projects";
import { ProjectIdentityMark } from "@/components/projects/project-identity-mark";
import { getProjectFreshness } from "@/lib/project-freshness";
import { db } from "@/db";
import { eq, and, inArray } from "drizzle-orm";
import { crewActions, projectCovers, showcaseEntries, showcaseImages } from "@/db/schema";
import Image from "next/image";
export async function savedIds(owner: string, kind = "project") {
  const a = await db
    .select({ id: crewActions.target })
    .from(crewActions)
    .where(and(eq(crewActions.owner, owner), eq(crewActions.kind, kind), eq(crewActions.value, "save")));
  return new Set(a.map((i) => i.id));
}
export async function gallery(ids: string[]) {
  if (!ids.length) return [];
  const covers = await db
    .select({ id: projectCovers.projectId })
    .from(projectCovers)
    .where(inArray(projectCovers.projectId, ids));
  const launches = await db
    .select({ id: showcaseImages.id, project: showcaseEntries.projectId, title: showcaseEntries.title })
    .from(showcaseImages)
    .innerJoin(showcaseEntries, eq(showcaseEntries.id, showcaseImages.entryId))
    .where(and(eq(showcaseEntries.reviewStatus, "APPROVED"), inArray(showcaseEntries.projectId, ids)))
    .orderBy(showcaseImages.sortOrder);
  return [...covers.map((x) => ({ id: "cover/" + x.id, project: x.id, title: "Buildcreww" })), ...launches];
}
export function Ad({ p, en }: { p?: Prefs | null; en: boolean }) {
  if (!p) return null;
  return (
    <div className="my-2 text-sm">
      <p className="break-words">{p.ad}</p>
      <small>
        {p.modes.map((m) => names(en)[modes.indexOf(m)]).join(" · ")}{" "}
        {p.rate > 0 ? " · " + p.rate + " PLN/h" : ""}
      </small>
    </div>
  );
}
export function Save({
  id,
  kind = "project",
  saved,
  en,
}: {
  id: string;
  kind?: string;
  saved: boolean;
  en: boolean;
}) {
  return (
    <form action={mark.bind(null, kind, id, saved ? "clear" : "save")}>
      <button
        className="crew-alt"
        aria-pressed={saved}
        title={saved ? (en ? "Remove" : "Usuń z zapisanych") : en ? "Save" : "Zapisz"}
      >
        <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
      </button>
    </form>
  );
}
export function Tile({
  p,
  en,
  score,
  reasons,
  roleId,
  saved,
  grid = false,
  cover,
}: {
  p: Awaited<ReturnType<typeof listProjects>>[number];
  en: boolean;
  score: number;
  reasons: string[];
  roleId?: string;
  saved: boolean;
  grid?: boolean;
  cover?: string;
}) {
  const l = labelsFor(en ? "en" : "pl"),
    roles = [...p.openRoles].sort((a, b) => Number(b.id === roleId) - Number(a.id === roleId));
  const url = "/projects/" + p.id;
  return (
    <article className="crew-panel crew-tile">
      {grid && (
        <Link
          href={url}
          className="crew-cover"
          style={
            {
              "--h": Array.from(p.name).reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 0),
            } as React.CSSProperties
          }
          aria-label={p.name}
        >
          {cover ? (
            <Image unoptimized fill src={imagePath(cover)} alt={p.name} className="object-cover" />
          ) : (
            <span className="text-[42px] tracking-[-.08em] font-bold text-black/80">
              {p.name.replace(/[^A-Z0-9]/g, "").length >= 2
                ? p.name.replace(/[^A-Z0-9]/g, "").slice(0, 2)
                : p.name.slice(0, 2)}
            </span>
          )}
        </Link>
      )}
      <div className="flex items-start gap-3">
        {!grid && (
          <ProjectIdentityMark name={p.name} tagline={p.tagline} projectType={p.projectType} size="sm" />
        )}
        <div className="min-w-0 flex-1">
          <small>
            {l.stages[p.stage]} · {getProjectFreshness(p.updatedAt, new Date(), en ? "en" : "pl").shortLabel}
          </small>
          <h3>
            <Link href={url}>{p.name}</Link>
          </h3>
        </div>
        <Save id={p.id} saved={saved} en={en} />
      </div>
      <p className="line-clamp-2">{p.tagline}</p>
      <div className="my-1">
        {roles.slice(0, grid ? 2 : 3).map((r) => (
          <div key={r.id} className="flex flex-wrap justify-between gap-x-3 border-t py-2">
            <strong>
              {l.roles[r.roleType]} × {r.open}
            </strong>
            <span>{termsText(r.terms, en)}</span>
          </div>
        ))}
        {roles.length > (grid ? 2 : 3) && (
          <Link href={url}>
            +{roles.length - (grid ? 2 : 3)} {en ? "roles" : "ról"}
          </Link>
        )}
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2">
        <div className="flex -space-x-2">
          {p.members.slice(0, 3).map((m) => (
            <Avatar
              key={m.userId}
              seed={m.userId}
              username={m.profile?.username || "?"}
              size="sm"
              className="h-6 w-6"
            />
          ))}
        </div>
        <Users size={14} />
        {p.members.length}
        <Clock3 size={14} />
        {p.commitment && l.commitments[p.commitment]}
        <small>{p.technologies.slice(0, 3).join(" · ")}</small>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div>
          <b className="crew-fit">{score}%</b> <small>{reasons.join(" · ")}</small>
        </div>
        <Link className="crew-btn" href={url}>
          {en ? "View" : "Zobacz"} <ArrowUpRight size={14} />
        </Link>
      </div>
    </article>
  );
}

export function imagePath(id: string) {
  return id.startsWith("cover/") ? "/api/" + id : "/api/launches/images/" + id;
}
