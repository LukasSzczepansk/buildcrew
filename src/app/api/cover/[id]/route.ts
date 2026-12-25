import { db } from "@/db";
import { and, eq } from "drizzle-orm";
import { projectCovers, projects, users } from "@/db/schema";
import { isUuid } from "@/lib/security";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return new Response(null, { status: 404 });
  const [row] = await db
    .select({ data: projectCovers.image })
    .from(projectCovers)
    .innerJoin(projects, eq(projects.id, projectCovers.projectId))
    .innerJoin(users, eq(users.id, projects.ownerId))
    .where(
      and(eq(projectCovers.projectId, id), eq(users.isSuspended, false), eq(projects.entryType, "PROJECT")),
    );
  if (!row) return new Response(null, { status: 404 });
  return new Response(Buffer.from(row.data, "base64"), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public,max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
