import { eq, desc } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getRequestLocale } from "@/lib/site-server";
import { labelsFor } from "@/lib/constants-i18n";
import { db } from "@/db";
import { projects, applications as a, projectRoles as r } from "@/db/schema";
import { Topbar } from "@/components/layout/topbar";
export default async function Applications() {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  const locale = await getRequestLocale(),
    en = locale === "en";
  const rows = await db
    .select({
      id: a.id,
      status: a.status,
      name: projects.name,
      p: projects.id,
      role: r.roleType,
      at: a.createdAt,
    })
    .from(a)
    .innerJoin(projects, eq(a.projectId, projects.id))
    .innerJoin(r, eq(a.roleId, r.id))
    .where(eq(a.applicantId, u.id))
    .orderBy(desc(a.createdAt));
  return (
    <>
      <Topbar title={en ? "My applications" : "Moje zgłoszenia"} />
      <div className="grid gap-3">
        {rows.map((x) => (
          <Link className="crew-panel" key={x.id} href={"/projects/" + x.p}>
            <h3>{x.name}</h3>
            {labelsFor(locale).roles[x.role]} · {x.at.toLocaleDateString(en ? "en-GB" : "pl-PL")} ·{" "}
            <b>
              {en
                ? x.status
                : { PENDING: "Oczekujące", ACCEPTED: "Przyjęte", REJECTED: "Odrzucone" }[x.status]}
            </b>
          </Link>
        ))}
        {!rows.length && (
          <Link className="crew-panel" href="/projects">
            {en ? "No applications. Browse projects" : "Brak zgłoszeń. Przejrzyj projekty"} ↗
          </Link>
        )}
      </div>
    </>
  );
}
