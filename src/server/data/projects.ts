import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { isUuid } from "@/lib/security";
import {
  blocks,
  profiles,
  projectMembers,
  projectFollows,
  projectRoles,
  projectTechnologies,
  projects,
  projectIdeaInterests,
  users,
  type Commitment,
  type Level,
  type RoleType,
  type Stage,
  type ProjectLanguage,
  type ProjectMarketScope,
  type ProjectNeed,
} from "@/db/schema";

export type ProjectFilters = {
  role?: RoleType;
  technology?: string;
  level?: Level;
  interest?: string;
  commitment?: Commitment;
  stage?: Stage;
  projectLanguage?: ProjectLanguage;
  marketScope?: ProjectMarketScope;
  need?: ProjectNeed;
  country?: string;
  search?: string;
};

async function attachRelations(projectRows: (typeof projects.$inferSelect)[], viewerId?: string) {
  const ids = projectRows.map((p) => p.id);
  if (ids.length === 0) return [];

  const [techRows, roleRows, memberRows, ownerRows, followRows] = await Promise.all([
    db.select().from(projectTechnologies).where(inArray(projectTechnologies.projectId, ids)),
    db.select().from(projectRoles).where(inArray(projectRoles.projectId, ids)),
    db.select().from(projectMembers).where(inArray(projectMembers.projectId, ids)),
    db
      .select({ userId: profiles.userId, username: profiles.username, avatarEmoji: profiles.avatarEmoji, email: users.email, isSuspended: users.isSuspended, lastActiveAt: users.lastActiveAt, lastLoginAt: users.lastLoginAt })
      .from(profiles)
      .innerJoin(users, eq(users.id, profiles.userId)),
    db.select({ projectId: projectFollows.projectId, userId: projectFollows.userId }).from(projectFollows).where(inArray(projectFollows.projectId, ids)),
  ]);

  const ownerMap = new Map(ownerRows.map((o) => [o.userId, { ...o, isDemo: o.email.toLowerCase().endsWith(".invalid"), lastActiveAt: o.lastActiveAt ?? o.lastLoginAt }]));
  const followerCount = new Map<string, number>();
  const viewerFollowing = new Set<string>();
  for (const follow of followRows) {
    followerCount.set(follow.projectId, (followerCount.get(follow.projectId) ?? 0) + 1);
    if (viewerId && follow.userId === viewerId) viewerFollowing.add(follow.projectId);
  }

  return projectRows.map((project) => {
    const technologies = techRows.filter((t) => t.projectId === project.id).map((t) => t.name);
    const roles = roleRows.filter((r) => r.projectId === project.id);
    const members = memberRows.filter((m) => m.projectId === project.id);
    const filledByRole = new Map<string, number>();
    for (const m of members) {
      if (m.roleId) filledByRole.set(m.roleId, (filledByRole.get(m.roleId) ?? 0) + 1);
    }
    const rolesWithAvailability = roles.map((r) => ({
      ...r,
      filled: filledByRole.get(r.id) ?? 0,
      open: Math.max(0, r.slots - (filledByRole.get(r.id) ?? 0)),
    }));
    return {
      ...project,
      expired:Date.now()-project.renewedAt.getTime()>=30*86400000,
      technologies,
      roles: rolesWithAvailability,
      openRoles: rolesWithAvailability.filter((r) => r.open > 0),
      members: members.map((m) => ({ ...m, profile: ownerMap.get(m.userId) ?? null })),
      owner: ownerMap.get(project.ownerId) ?? null,
      followerCount: followerCount.get(project.id) ?? 0,
      viewerFollowing: viewerFollowing.has(project.id),
      viewerCanFollow: Boolean(viewerId && viewerId !== project.ownerId),
    };
  });
}

export async function listProjects(filters: ProjectFilters = {}, viewerId?: string) {
  const conditions = [eq(projects.entryType, "PROJECT"), eq(projects.lifecycleStatus, "ACTIVE")] as ReturnType<typeof eq>[];
  if (filters.stage) conditions.push(eq(projects.stage, filters.stage));
  if (filters.commitment) conditions.push(eq(projects.commitment, filters.commitment));
  if (filters.projectLanguage) conditions.push(eq(projects.projectLanguage, filters.projectLanguage));
  if (filters.marketScope) conditions.push(eq(projects.marketScope, filters.marketScope));
  if (filters.country) conditions.push(eq(projects.country, filters.country));
  if (filters.need) conditions.push(sql`${filters.need} = any(${projects.needs})` as unknown as ReturnType<typeof eq>);
  if (filters.search) {
    // Escape LIKE wildcards so user input like "100%" or "a_b" is matched literally.
    const pattern = "%" + filters.search.trim().replace(/[\\%_]/g, (char) => "\\" + char) + "%";
    conditions.push(sql`(
      ${projects.name} ilike ${pattern}
      or ${projects.tagline} ilike ${pattern}
      or ${projects.description} ilike ${pattern}
      or array_to_string(${projects.interests}, ' ') ilike ${pattern}
      or exists (select 1 from ${projectTechnologies} where ${projectTechnologies.projectId} = ${projects.id} and ${projectTechnologies.name} ilike ${pattern})
    )` as unknown as ReturnType<typeof eq>);
  }
  if (filters.interest) {
    conditions.push(sql`${filters.interest} = any(${projects.interests})` as unknown as ReturnType<typeof eq>);
  }

  const rows = await db
    .select()
    .from(projects)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(projects.updatedAt));

  let withRelations = (await attachRelations(rows, viewerId)).filter((p) => !p.owner?.isSuspended && p.openRoles.length && !p.expired);

  if (viewerId) {
    const blockRows = await db.select({ blockerId: blocks.blockerId, blockedId: blocks.blockedId }).from(blocks)
      .where(sql`${blocks.blockerId} = ${viewerId} or ${blocks.blockedId} = ${viewerId}`);
    const blockedIds = new Set(blockRows.map((b) => b.blockerId === viewerId ? b.blockedId : b.blockerId));
    withRelations = withRelations.filter((p) => !blockedIds.has(p.ownerId));
  }

  if (filters.role) {
    withRelations = withRelations.filter((p) => p.roles.some((r) => r.roleType === filters.role));
  }
  if (filters.technology) {
    withRelations = withRelations.filter((p) => p.technologies.includes(filters.technology!) || p.roles.some((role) => role.skills.includes(filters.technology!)));
  }
  if (filters.level) {
    withRelations = withRelations.filter((p) => p.roles.some((r) => r.preferredLevel === filters.level));
  }

  return withRelations;
}

export async function listProjectsForSitemap() {
  return db
    .select({ id: projects.id, updatedAt: projects.updatedAt })
    .from(projects)
    .innerJoin(users, eq(users.id, projects.ownerId))
    .where(and(eq(projects.entryType, "PROJECT"), eq(users.isSuspended, false)))
    .orderBy(desc(projects.updatedAt));
}

export async function listPublicProjectsForLanding(limit = 3) {
  const rows = await db
    .select()
    .from(projects)
    .where(and(eq(projects.entryType, "PROJECT"), eq(projects.lifecycleStatus, "ACTIVE")))
    .orderBy(desc(projects.updatedAt))
    .limit(limit);

  return (await attachRelations(rows)).filter((project) => !project.owner?.isSuspended);
}

export async function getProjectById(id: string) {
  if (!isUuid(id)) return null;
  const rows = await db.select().from(projects).where(and(eq(projects.id, id), eq(projects.entryType, "PROJECT"))).limit(1);
  if (!rows[0]) return null;
  const [withRelations] = await attachRelations(rows);
  if (!withRelations || withRelations.owner?.isSuspended) return null;

  const memberIds = withRelations.members.map((m) => m.userId);
  const memberProfiles = memberIds.length
    ? await db
        .select({ userId: profiles.userId, username: profiles.username, avatarEmoji: profiles.avatarEmoji, role: profiles.role, lastActiveAt: users.lastActiveAt, lastLoginAt: users.lastLoginAt })
        .from(profiles)
        .innerJoin(users, eq(users.id, profiles.userId))
        .where(inArray(profiles.userId, memberIds))
    : [];
  const profileMap = new Map(memberProfiles.map((p) => [p.userId, { ...p, lastActiveAt: p.lastActiveAt ?? p.lastLoginAt }]));

  return {
    ...withRelations,
    members: withRelations.members.map((m) => ({
      ...m,
      profile: profileMap.get(m.userId) ?? null,
    })),
  };
}

export async function listProjectsForOwner(ownerId: string) {
  const rows = await db.select().from(projects).where(and(eq(projects.ownerId, ownerId), eq(projects.entryType, "PROJECT"))).orderBy(desc(projects.createdAt));
  return attachRelations(rows);
}

export async function listProjectsForMember(userId: string) {
  const memberRows = await db.select().from(projectMembers).where(eq(projectMembers.userId, userId));
  const ids = memberRows.map((m) => m.projectId);
  if (ids.length === 0) return [];
  const rows = await db.select().from(projects).where(and(inArray(projects.id, ids), eq(projects.entryType, "PROJECT"))).orderBy(desc(projects.createdAt));
  return attachRelations(rows);
}


export async function listIdeas(viewerId?: string) {
  const rows = await db.select().from(projects).where(eq(projects.entryType, "IDEA")).orderBy(desc(projects.createdAt));
  let ideas = await attachRelations(rows);
  if (!ideas.length) return [];
  if (viewerId) {
    const blockRows = await db.select({ blockerId: blocks.blockerId, blockedId: blocks.blockedId }).from(blocks)
      .where(sql`${blocks.blockerId} = ${viewerId} or ${blocks.blockedId} = ${viewerId}`);
    const blockedIds = new Set(blockRows.map((b) => b.blockerId === viewerId ? b.blockedId : b.blockerId));
    ideas = ideas.filter((idea) => !blockedIds.has(idea.ownerId));
  }
  const ids = ideas.map((idea) => idea.id);
  const interestRows = await db.select().from(projectIdeaInterests).where(inArray(projectIdeaInterests.projectId, ids));
  const counts = new Map<string, number>();
  const mine = new Set<string>();
  for (const row of interestRows) {
    counts.set(row.projectId, (counts.get(row.projectId) ?? 0) + 1);
    if (viewerId && row.userId === viewerId) mine.add(row.projectId);
  }
  return ideas.filter((idea) => !idea.owner?.isSuspended).map((idea) => ({
    ...idea,
    interestedCount: counts.get(idea.id) ?? 0,
    viewerInterested: mine.has(idea.id),
  }));
}

export async function getIdeaById(id: string, viewerId?: string) {
  if (!isUuid(id)) return null;
  const rows = await db.select().from(projects).where(and(eq(projects.id, id), eq(projects.entryType, "IDEA"))).limit(1);
  if (!rows[0]) return null;
  const [idea] = await attachRelations(rows);
  if (!idea || idea.owner?.isSuspended) return null;
  if (viewerId) {
    const blockRows = await db.select({ blockerId: blocks.blockerId, blockedId: blocks.blockedId }).from(blocks)
      .where(sql`(${blocks.blockerId} = ${viewerId} and ${blocks.blockedId} = ${idea.ownerId}) or (${blocks.blockerId} = ${idea.ownerId} and ${blocks.blockedId} = ${viewerId})`).limit(1);
    if (blockRows[0]) return null;
  }
  const interestRows = await db.select().from(projectIdeaInterests).where(eq(projectIdeaInterests.projectId, id));
  const interestedUserIds = interestRows.map((row) => row.userId);
  const interestedProfiles = interestedUserIds.length
    ? await db.select({ userId: profiles.userId, username: profiles.username, role: profiles.role })
        .from(profiles)
        .innerJoin(users, eq(users.id, profiles.userId))
        .where(and(inArray(profiles.userId, interestedUserIds), eq(users.isSuspended, false)))
    : [];
  return {
    ...idea,
    interestedCount: interestRows.length,
    viewerInterested: viewerId ? interestedUserIds.includes(viewerId) : false,
    interestedProfiles,
  };
}
