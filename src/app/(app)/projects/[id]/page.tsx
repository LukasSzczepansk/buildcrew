import {imagePath,gallery,Save,savedIds} from "@/components/crew/cards"
import {ChangeTerms} from "@/components/crew/editor"
import {termsText,notice} from "@/lib/terms"
import {computeProjectMatch} from "@/lib/project-matching"
import {Discussion,Recent} from "@/components/crew/extras"
import Image from "next/image"
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ExternalLink, RefreshCw, ShieldAlert } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TechnologyStack } from "@/components/ui/technology-badge";
import { Topbar } from "@/components/layout/topbar";
import { ApplyDialog } from "@/components/projects/apply-dialog";
import { ProjectIdentityMark } from "@/components/projects/project-identity-mark";
import { ShareProjectButton } from "@/components/projects/share-project-button";
import { ProjectFollowButton } from "@/components/projects/project-follow-button";
import { ProjectUpdateComposer } from "@/components/projects/project-update-composer";
import { SocialFeedCard } from "@/components/feed/social-feed-card";
import { LeaveProjectButton } from "@/components/projects/project-team-manager";
import { CollaborationCheckin } from "@/components/projects/collaboration-checkin";
import { ContentReportDialog } from "@/components/moderation/content-report-dialog";
import { labelsFor } from "@/lib/constants-i18n";
import { internationalLabels } from "@/lib/international";
import { countryLabel } from "@/lib/countries";
import { getRequestLocale } from "@/lib/site-server";
import type { AppLocale } from "@/lib/site-config";
import { getCurrentUser } from "@/lib/auth";
import { getProjectFreshness } from "@/lib/project-freshness";
import { getProjectById } from "@/server/data/projects";
import { getProjectFollowState, listProjectCredits, listProjectUpdates, PROJECT_UPDATE_KIND_LABELS } from "@/server/data/social-projects";
import { listSocialPostsForProject } from "@/server/data/social-posts";
import { getProfileByUserId } from "@/server/data/profiles";
import { isBlockedEitherWay } from "@/server/data/moderation";
import type { Level, RoleType } from "@/db/schema";
import { refreshProjectRecruitmentAction } from "@/server/actions/projects";
import { TeamGaps } from "@/components/projects/team-gaps";
import { BuildCardShare } from "@/components/projects/build-card-share";
import { TrialTaskPanel } from "@/components/projects/trial-task-panel";
import { listActiveTrialTasksForProject, listMyTrialAttempts } from "@/server/data/trial-tasks";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const [{ id }, locale] = await Promise.all([params, getRequestLocale()]);
  const project = await getProjectById(id);
  return { title: project ? `${project.name} - BuildCrew` : `${locale === "en" ? "Project" : "Projekt"} - BuildCrew` };
}

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const locale = await getRequestLocale();
  const en = locale === "en";
  const labels = labelsFor(locale);
  const intl = internationalLabels(locale);
  const { id } = await params;
  const query = await searchParams;
  const project = await getProjectById(id);

  if (!project) notFound();
  if (project.ownerId !== user.id && (await isBlockedEitherWay(user.id, project.ownerId))) notFound();

  const [myProfile, ownerProfile, followState, updates, feedPosts, credits] = await Promise.all([
    getProfileByUserId(user.id),
    project.owner ? getProfileByUserId(project.ownerId) : Promise.resolve(null),
    getProjectFollowState(project.id, user.id),
    listProjectUpdates(project.id, 8),
    listSocialPostsForProject(project.id, user.id, 6),
    project.lifecycleStatus === "COMPLETED" ? listProjectCredits(project.id) : Promise.resolve([]),
  ]);

  const expired=project.expired
  const [images,saved]=await Promise.all([gallery([id]),savedIds(user.id)])
  const fit=myProfile?computeProjectMatch(myProfile,project,locale):null
  const best=project.openRoles.find(r=>r.id===fit?.roleId)
  const isOwner = project.ownerId === user.id;
  const myMembership = project.members.find((member) => member.userId === user.id);
  const isMember = Boolean(myMembership);
  // Trial tasks: candidates see the task for a role they could still join; the brief is revealed only after they start.
  const trialTasks = project.lifecycleStatus === "ACTIVE" && !isOwner ? await listActiveTrialTasksForProject(project.id) : [];
  const myTrialAttempts = trialTasks.length ? await listMyTrialAttempts(user.id, trialTasks.map((task) => task.id)) : [];
  const openSlots = project.openRoles.reduce((sum, role) => sum + Math.max(0, role.open ?? 0), 0);
  const freshness = getProjectFreshness(project.renewedAt, new Date(), locale);
  const staleRecruitment = project.lifecycleStatus === "ACTIVE" && openSlots > 0 && freshness.stale;

  return (
    <div>
      <Topbar />

      {images[0]&&<Image unoptimized width={1240} height={390} alt={project.name} className="mb-5 max-h-80 w-full rounded-xl object-cover" src={imagePath(images[0].id)}/>}
      <section className="border-b border-[var(--bc-line)] pb-6 pt-1">
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-start">
          <div className="flex min-w-0 items-start gap-4">
            <ProjectIdentityMark
              name={project.name}
              tagline={project.tagline}
              projectType={project.projectType}
              technologies={project.technologies}
              size="md"
            />

            <div className="min-w-0 pt-0.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[28px] font-semibold leading-[34px] tracking-[-0.02em] text-[var(--bc-ink)] sm:text-[30px]">
                  {project.name}
                </h1>
                <Badge variant="secondary">{labels.stages[project.stage]}</Badge>
                {project.owner?.isDemo ? <Badge variant="outline">BuildCrew Lab</Badge> : null}
                {project.lifecycleStatus === "COMPLETED" ? <Badge variant="success">{en ? "Completed" : "Ukończony"}</Badge> : project.lifecycleStatus === "PAUSED" ? <Badge variant="outline">{en ? "Paused" : "Wstrzymany"}</Badge> : null}
                {project.lifecycleStatus === "ACTIVE" ? <Badge variant={staleRecruitment ? "outline" : "secondary"}>{freshness.shortLabel}</Badge> : null}
              </div>

              <p className="mt-2 max-w-[760px] text-[15px] leading-[22px] text-[var(--bc-muted)]">
                {project.tagline}
              </p>

              {project.technologies.length ? (
                <TechnologyStack items={project.technologies} max={5} compact className="mt-4" />
              ) : null}
            </div>
          </div>

          <ProjectHeaderActions
            projectId={project.id}
            projectName={project.name}
            projectTagline={project.tagline}
            openRoles={project.openRoles.map((role) => ({ id: role.id, roleType: role.roleType }))}
            isOwner={isOwner}
            isMember={isMember}
            initialFollowing={followState.following}
            followerCount={followState.followers}
            locale={locale}
          />
        </div>
      </section>

      {isOwner && staleRecruitment ? (
        <section className="mt-5 border-l-[3px] border-amber-400 bg-amber-50/70 px-4 py-3 dark:bg-amber-500/5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-[var(--bc-ink)]">{en ? "Are you still recruiting for this project?" : "Czy nadal rekrutujesz do tego projektu?"}</p>
              <p className="mt-1 text-[13px] leading-5 text-[var(--bc-muted)]">{freshness.label}. {en ? "Confirm recruitment so others know these roles are still open." : "Potwierdź rekrutację, aby inni wiedzieli, że te role są nadal otwarte."}</p>
            </div>
            <form action={refreshProjectRecruitmentAction}>
              <input type="hidden" name="projectId" value={project.id} />
              <Button type="submit" size="sm" className="gap-1.5">
                <RefreshCw className="h-3.5 w-3.5" /> {en ? "Still recruiting" : "Tak, nadal szukamy"}
              </Button>
            </form>
          </div>
        </section>
      ) : null}

      {query.created === "1" && isOwner ? (
        <section className="mt-5 border-l-2 border-[var(--bc-accent)] bg-[var(--bc-surface-subtle)] px-4 py-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-[var(--bc-ink)]">{en ? "Your project is live." : "Twój projekt jest opublikowany."}</p>
              <p className="mt-1 text-[13px] leading-5 text-[var(--bc-muted)]">
                {en ? "Now find your first collaborators or share the project outside BuildCrew." : "Teraz znajdź pierwszych współtwórców albo udostępnij projekt poza BuildCrew."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link href="/builders">{en ? "Find people" : "Znajdź ludzi"}</Link>
              </Button>
              <ShareProjectButton
                projectId={project.id}
                projectName={project.name}
                projectTagline={project.tagline}
                openRoles={project.openRoles.map((role) => ({ id: role.id, roleType: role.roleType }))}
                compact
              />
            </div>
          </div>
        </section>
      ) : null}

      <div className="mt-5 flex items-start gap-2 border-y border-[var(--bc-line)] py-3 text-[13px] leading-5 text-[var(--bc-muted)]">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <p>
          <span className="font-medium text-[var(--bc-ink)]">{en ? "Safe collaboration:" : "Bezpieczna współpraca:"}</span>{" "}
          {en ? "do not send money, passwords, or API secrets to people you meet on the platform." : "nie wysyłaj pieniędzy, haseł ani sekretów API osobom poznanym na platformie."}
        </p>
      </div>

      {project.lifecycleStatus === "COMPLETED" && project.outcome ? (
        <section className="mt-6 border-l-[3px] border-[var(--bc-accent)] bg-[var(--bc-surface-subtle)] px-4 py-3">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--bc-faint)]">{en ? "Project outcome" : "Rezultat projektu"}</p>
          <p className="mt-1.5 max-w-[900px] text-[14px] leading-6 text-[var(--bc-ink)]">{project.outcome}</p>
        </section>
      ) : null}

      <Recent owner={user.id} project={id}/>
      <nav className="crew-tabs mt-5"><Save id={id} saved={saved.has(id)} en={en}/>{["about","roles","team","updates","gallery","discussion"].map((k,i)=><a key={k} className="crew-alt" href={"#"+k}>{(en?["Overview","Roles","Team","Updates","Gallery","Discussion"]:["Przegląd","Role","Zespół","Aktualności","Galeria","Dyskusja"])[i]}</a>)}</nav>
      {expired&&project.lifecycleStatus==="ACTIVE"&&<p className="crew-panel">{en?"Recruitment expired":"Rekrutacja wygasła"}</p>}
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] xl:gap-12">
        <main className="min-w-0">
          <div id="about"/><ProjectSection title={en ? "About the project" : "O projekcie"} first>
            <div className="max-w-[820px] space-y-4 text-[14px] leading-[22px] text-[var(--bc-muted)]">
              <p className="whitespace-pre-line">{project.description}</p>
            </div>

            {project.goal ? (
              <div className="mt-6 border-l-[3px] border-[var(--bc-accent)] pl-4">
                <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[var(--bc-faint)]">{en ? "Next goal" : "Najbliższy cel"}</p>
                <p className="mt-1.5 max-w-[780px] text-[14px] leading-[21px] text-[var(--bc-ink)]">{project.goal}</p>
              </div>
            ) : null}

            {project.existingAssets.length ? (
              <div className="mt-6">
                <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[var(--bc-faint)]">{en ? "What already exists" : "Co już istnieje"}</p>
                <p className="mt-1.5 text-sm leading-5 text-[var(--bc-muted)]">
                  {project.existingAssets.map((item) => labels.projectAssets[item]).join(" · ")}
                </p>
              </div>
            ) : null}

            {project.ownerContribution ? (
              <div className="mt-6 border-l-2 border-[var(--bc-line-strong)] pl-4 text-sm leading-5 text-[var(--bc-muted)]">
                <span className="font-medium text-[var(--bc-ink)]">{en ? "Owner contribution: " : "Wkład autora: "}</span>
                {project.ownerContribution}
              </div>
            ) : null}
          </ProjectSection>

          <div id="updates"/><ProjectSection title={en ? "Updates" : "Aktualizacje"}>
            {isOwner && project.lifecycleStatus !== "COMPLETED" ? <ProjectUpdateComposer projectId={project.id} /> : null}
            {feedPosts.length ? <div className={`${isOwner && project.lifecycleStatus !== "COMPLETED" ? "mt-4" : ""} space-y-3`}>{feedPosts.map((post) => <SocialFeedCard key={post.id} item={post} locale={locale} viewerId={user.id} />)}</div> : null}
            {updates.length ? (
              <div className={`${(isOwner && project.lifecycleStatus !== "COMPLETED") || feedPosts.length ? "mt-4" : ""} border-y border-[var(--bc-line)]`}>
                {updates.map((update) => (
                  <article key={update.id} className="grid gap-2 border-b border-[var(--bc-line)] py-4 last:border-b-0 sm:grid-cols-[110px_minmax(0,1fr)] sm:gap-5">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--bc-faint)]">{projectUpdateKindLabel(update.kind, locale)}</p>
                      <p className="mt-1 text-[11px] text-[var(--bc-faint)]">{update.createdAt.toLocaleDateString(en ? "en-US" : "pl-PL", { day: "2-digit", month: "short" })}</p>
                    </div>
                    <div>
                      <p className="whitespace-pre-line text-sm leading-5 text-[var(--bc-ink)]">{update.body}</p>
                      <p className="mt-1.5 text-[11px] text-[var(--bc-faint)]">{update.username}</p>
                    </div>
                  </article>
                ))}
              </div>
            ) : feedPosts.length ? null : (
              <p className="text-sm leading-5 text-[var(--bc-muted)]">{en ? "No updates yet. As the project moves forward, a short progress history will appear here." : "Brak aktualizacji. Gdy projekt ruszy do przodu, tutaj pojawi się krótka historia postępu."}</p>
            )}
          </ProjectSection>

          {project.lifecycleStatus === "COMPLETED" && credits.length ? (
            <ProjectSection title={en ? "Built by" : "Zbudowali"}>
              {credits.find((credit) => credit.userId === user.id) ? (
                <div className="mb-5"><BuildCardShare projectId={project.id} creditId={credits.find((credit) => credit.userId === user.id)!.id} projectName={project.name} /></div>
              ) : null}
              <div className="border-y border-[var(--bc-line)]">
                {credits.map((credit) => (
                  <div key={credit.id} className="grid gap-2 border-b border-[var(--bc-line)] py-3.5 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-center">
                    {credit.userId ? <Link href={`/builders/${credit.userId}`} className="text-sm font-semibold hover:underline">{credit.usernameSnapshot}</Link> : <p className="text-sm font-semibold">{credit.usernameSnapshot}</p>}
                    <p className="text-[12px] text-[var(--bc-muted)] sm:text-right">{credit.isOwner ? (en ? "Owner" : "Autor") : credit.roleType ? labels.roles[credit.roleType] : (en ? "Collaborator" : "Współtwórca")}</p>
                  </div>
                ))}
              </div>
            </ProjectSection>
          ) : null}

          <div id="roles"/><small>{notice(en)}</small><ProjectSection title={en ? "Who we are looking for" : "Kogo szukamy"}>
            {project.roles.length === 0 ? (
              <p className="text-sm text-[var(--bc-muted)]">{en ? "No open roles." : "Brak otwartych ról."}</p>
            ) : (
              <div className="border-y border-[var(--bc-line)]">
                {project.roles.map((role) => {
                  const alreadyMember = project.members.some(
                    (member) => member.roleId === role.id && member.userId === user.id,
                  );

                  return (
                    <div
                      key={role.id} id={"role"+role.id}
                      className="grid gap-3 border-b border-[var(--bc-line)] py-5 last:border-b-0 sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:gap-5"
                    >
                      <div>
                        <p className="text-[14px] font-semibold leading-5 text-[var(--bc-ink)]">{labels.roles[role.roleType]}</p>
                        <p className="mt-1 text-[12px] leading-4 text-[var(--bc-faint)]">
                          {role.preferredLevel ? labels.levels[role.preferredLevel as Level] : (en ? "Any level" : "Dowolny poziom")}
                        </p>
                      </div>

                      <div className="min-w-0">
                        {isOwner?<ChangeTerms en={en} id={role.id} initial={role.terms}/>:<strong className="crew-fit">{termsText(role.terms,en)}</strong>}
                        {role.description ? (
                          <p className="max-w-[680px] text-sm leading-5 text-[var(--bc-muted)]">{role.description}</p>
                        ) : (
                          <p className="text-sm text-[var(--bc-faint)]">{en ? "No additional role description." : "Brak dodatkowego opisu roli."}</p>
                        )}

                        {role.skills.length ? <TechnologyStack items={role.skills} max={5} compact className="mt-2.5" /> : null}

                        <p className="mt-2 text-[12px] text-[var(--bc-faint)]">
                          {role.open} {en ? (role.open === 1 ? "spot" : "spots") : (role.open === 1 ? "miejsce" : "miejsca")}
                        </p>

                        {(() => {
                          const task = trialTasks.find((item) => item.roleId === role.id);
                          if (expired || !task || alreadyMember || role.open <= 0) return null;
                          const attempt = myTrialAttempts.find((item) => item.trialTaskId === task.id);
                          return (
                            <TrialTaskPanel
                              task={{ id: task.id, title: task.title, timeLimitMinutes: task.timeLimitMinutes, brief: attempt ? task.brief : undefined }}
                              attempt={attempt ? { id: attempt.id, status: attempt.status, dueAt: attempt.dueAt.toISOString(), submittedAt: attempt.submittedAt?.toISOString() ?? null, reviewNote: attempt.reviewNote } : null}
                            />
                          );
                        })()}
                      </div>

                      <div className="flex items-start sm:justify-end">
                        {project.lifecycleStatus === "COMPLETED" ? (
                          <Badge variant="secondary">{en ? "Project completed" : "Projekt ukończony"}</Badge>
                        ) : expired||project.lifecycleStatus === "PAUSED" ? (
                          <Badge variant="outline">{en ? "Recruitment paused" : "Rekrutacja wstrzymana"}</Badge>
                        ) : isOwner ? (
                          <Badge variant={role.open > 0 ? "success" : "secondary"}>{role.open > 0 ? (en ? "Open" : "Otwarte") : (en ? "Filled" : "Obsadzone")}</Badge>
                        ) : alreadyMember ? (
                          <Badge variant="success">{en ? "You are on the team" : "Jesteś w ekipie"}</Badge>
                        ) : role.open > 0 && myProfile ? (
                          <ApplyDialog terms={termsText(role.terms,en)}
                            projectId={project.id}
                            roleId={role.id}
                            roleType={role.roleType as RoleType}
                            myProfile={{
                              role: myProfile.role as RoleType | null,
                              skills: myProfile.skills,
                              level: myProfile.level as Level | null,
                              weeklyHours: myProfile.weeklyHours,
                            }}
                          />
                        ) : (
                          <Badge variant="secondary">{en ? "Filled" : "Obsadzone"}</Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ProjectSection>
          <div id="gallery" className="crew-panel my-5"><h3>{en?"Gallery":"Galeria"}</h3>{images.length?images.map(i=><Image key={i.id} unoptimized src={imagePath(i.id)} alt={i.title} width={1100} height={600} className="my-3 h-auto w-full rounded-xl"/>):<p>{en?"Images from linked launches will appear here.":"Tutaj pojawią się zdjęcia z powiązanych premier."}</p>}</div>
          <Discussion owner={user.id} id={project.id} en={en} active={project.lifecycleStatus==="ACTIVE"}/>
        </main>

        <aside className="space-y-7 lg:sticky lg:top-6 lg:self-start">
          {best&&!expired&&!isOwner&&!isMember&&project.lifecycleStatus==="ACTIVE"&&<div className="crew-panel grid gap-3"><h3>{labels.roles[best.roleType]} · {fit?.score}%</h3>{termsText(best.terms,en)}<small>{fit?.reasons.join(" · ")}</small><a className="crew-btn" href={"#role"+best.id}>{en?"Apply":"Zgłoś się"}</a></div>}
          <SideSection title={en ? "Details" : "Szczegóły"}>
            <dl className="space-y-0">
              <Detail label={en ? "Status" : "Status"} value={project.lifecycleStatus === "COMPLETED" ? (en ? "Completed" : "Ukończony") : expired||project.lifecycleStatus === "PAUSED" ? (en ? "Paused" : "Wstrzymany") : (en ? "Active" : "Aktywny")} />
              <Detail label={en ? "Stage" : "Etap"} value={labels.stages[project.stage]} />
              {project.projectType ? <Detail label={en ? "Type" : "Typ"} value={labels.projectTypes[project.projectType]} /> : null}
              {project.commitment ? <Detail label={en ? "Time" : "Czas"} value={labels.commitments[project.commitment]} /> : null}
              {project.collaborationMode ? <Detail label={en ? "Mode" : "Tryb pracy"} value={labels.collaborationModes[project.collaborationMode]} /> : null}
              <Detail label={en ? "Project language" : "Język projektu"} value={intl.projectLanguage[project.projectLanguage]} />
              <Detail label={en ? "Collaboration reach" : "Zasięg współpracy"} value={intl.marketScope[project.marketScope]} />
              {project.country ? <Detail label={en ? "Country" : "Kraj"} value={countryLabel(project.country)} /> : null}
              {project.collaborationPace ? <Detail label={en ? "Pace" : "Tempo"} value={labels.collaborationPaces[project.collaborationPace]} /> : null}
              {project.duration ? <Detail label={en ? "Duration" : "Horyzont"} value={labels.durations[project.duration]} /> : null}
              {project.character.length ? (
                <Detail label={en ? "Character" : "Charakter projektu"} value={project.character.map((item) => labels.characters[item]).join(" · ")} />
              ) : null}
            </dl>
          </SideSection>

          <SideSection title={en ? "What this project needs" : "Czego potrzebuje projekt"}>
            <div className="flex flex-wrap gap-1.5">{project.needs.map((need) => <Badge key={need} variant="outline">{intl.needs[need]}</Badge>)}</div>
            {project.needs.includes("FUNDING") ? <div className="mt-3 space-y-1.5 text-[12px] leading-5 text-[var(--bc-muted)]">
              {project.fundingStage ? <p><span className="font-medium text-[var(--bc-ink)]">{en ? "Stage:" : "Etap:"}</span> {intl.fundingStage[project.fundingStage]}</p> : null}
              {project.fundingAmount ? <p><span className="font-medium text-[var(--bc-ink)]">{en ? "Target:" : "Cel:"}</span> {project.fundingAmount}</p> : null}
              {project.fundingUse ? <p>{project.fundingUse}</p> : null}
              {project.pitchDeckUrl ? <ExternalProjectLink href={project.pitchDeckUrl} label={en ? "Pitch deck" : "Pitch deck"} /> : null}
            </div> : null}
          </SideSection>

          {project.repositoryUrl || project.demoUrl || project.designUrl || project.docsUrl ? (
            <SideSection title={en ? "Links" : "Linki"}>
              <div className="space-y-1 text-sm">
                {project.repositoryUrl ? <ExternalProjectLink href={project.repositoryUrl} label={en ? "Repository" : "Repozytorium"} /> : null}
                {project.demoUrl ? <ExternalProjectLink href={project.demoUrl} label="Demo / landing" /> : null}
                {project.designUrl ? <ExternalProjectLink href={project.designUrl} label="Design / Figma" /> : null}
                {project.docsUrl ? <ExternalProjectLink href={project.docsUrl} label={en ? "Documentation" : "Dokumentacja"} /> : null}
              </div>
            </SideSection>
          ) : null}

          {ownerProfile ? (
            <SideSection title={en ? "Owner" : "Autor"}>
              <Link
                href={`/builders/${ownerProfile.userId}`}
                className="-mx-2 flex items-center gap-3 rounded-[5px] px-2 py-1.5 transition-colors hover:bg-[var(--bc-surface-hover)]"
              >
                <Avatar username={ownerProfile.username} seed={ownerProfile.userId} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[var(--bc-ink)]">{ownerProfile.username}</p>
                  <p className="mt-0.5 text-[12px] text-[var(--bc-muted)]">
                    {ownerProfile.role ? labels.roles[ownerProfile.role as RoleType] : ""}
                  </p>
                </div>
              </Link>
            </SideSection>
          ) : null}

          {project.roles.length > 0 ? (
            <SideSection title={en ? "Team completeness" : "Skład zespołu"}>
              <TeamGaps roles={project.roles} isOwner={isOwner} locale={locale} />
            </SideSection>
          ) : null}

          <div id="team"/><SideSection title={`${en ? "Team" : "Zespół"} · ${project.members.length}`}>
            <div className="space-y-1">
              {project.members.map((member) => (
                <Link
                  key={member.userId}
                  href={`/builders/${member.userId}`}
                  className="-mx-2 flex min-h-11 items-center gap-3 rounded-[5px] px-2 py-1.5 transition-colors hover:bg-[var(--bc-surface-hover)]"
                >
                  <Avatar username={member.profile?.username ?? "Builder"} seed={member.userId} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--bc-ink)]">{member.profile?.username ?? "Builder"}</p>
                    <p className="mt-0.5 text-[12px] text-[var(--bc-muted)]">
                      {member.isOwner ? (en ? "Owner" : "Autor") : member.roleType ? labels.roles[member.roleType] : (en ? "Member" : "Członek")}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </SideSection>

          {isOwner ? (
            <div className="space-y-2 pt-1">
              <Button asChild className="w-full">
                <Link href={`/projects/${project.id}/manage`}>{en ? "Manage team" : "Zarządzaj zespołem"}</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link href={`/projects/${project.id}/applications`}>{en ? "Applications" : "Zgłoszenia"}</Link>
              </Button>
            </div>
          ) : null}

          {!isOwner && isMember ? (
            <div className="space-y-3 border-t border-[var(--bc-line)] pt-5">
              <p className="text-[13px] text-[var(--bc-muted)]">{en ? "You are a member of this team." : "Jesteś członkiem tego zespołu."}</p>
              {myMembership && !myMembership.isOwner ? <CollaborationCheckin projectId={project.id} memberId={myMembership.userId} status={myMembership.collaborationStatus} memberConfirmed={Boolean(myMembership.memberConfirmedAt)} ownerConfirmed={Boolean(myMembership.ownerConfirmedAt)} viewerRole="MEMBER" joinedAt={myMembership.joinedAt} /> : null}
              <LeaveProjectButton projectId={project.id} projectName={project.name} />
            </div>
          ) : null}

          {isOwner && project.members.some((member) => !member.isOwner) ? (
            <SideSection title={en ? "Collaboration checks" : "Potwierdzenie współpracy"}>
              <div className="space-y-3">
                {project.members.filter((member) => !member.isOwner).map((member) => <div key={member.userId} className="rounded-[var(--bc-radius)] border border-[var(--bc-line)] p-3"><p className="mb-2 text-[12px] font-semibold text-[var(--bc-ink)]">{member.profile?.username ?? (en ? "Team member" : "Członek zespołu")}</p><CollaborationCheckin projectId={project.id} memberId={member.userId} status={member.collaborationStatus} memberConfirmed={Boolean(member.memberConfirmedAt)} ownerConfirmed={Boolean(member.ownerConfirmedAt)} viewerRole="OWNER" compact joinedAt={member.joinedAt} /></div>)}
              </div>
            </SideSection>
          ) : null}

          {!isOwner ? <div className="border-t border-[var(--bc-line)] pt-3"><ContentReportDialog targetType="PROJECT" targetId={project.id} label={en ? "Report project" : "Zgłoś projekt"} compact /></div> : null}
        </aside>
      </div>
    </div>
  );
}

function ProjectHeaderActions({
  projectId,
  projectName,
  projectTagline,
  openRoles,
  isOwner,
  isMember,
  initialFollowing,
  followerCount,
  locale,
}: {
  projectId: string;
  projectName: string;
  projectTagline: string;
  openRoles: { id: string; roleType: RoleType }[];
  isOwner: boolean;
  isMember: boolean;
  initialFollowing: boolean;
  followerCount: number;
  locale: AppLocale;
}) {
  const en = locale === "en";
  return (
    <div className="flex flex-wrap items-center gap-2 xl:max-w-[460px] xl:justify-end">
      {isOwner ? (
        <Button asChild size="sm">
          <Link href={`/projects/${projectId}/manage`}>{en ? "Manage project" : "Zarządzaj projektem"}</Link>
        </Button>
      ) : isMember ? (
        <Button asChild size="sm">
          <Link href={`/projects/${projectId}/workspace`}>{en ? "Team workspace" : "Workspace zespołu"}</Link>
        </Button>
      ) : null}

      {isOwner ? (
        <Button asChild variant="outline" size="sm">
          <Link href={`/projects/${projectId}/workspace`}>Workspace</Link>
        </Button>
      ) : null}

      <ProjectFollowButton projectId={projectId} initialFollowing={initialFollowing} initialFollowers={followerCount} owner={isOwner} compact />

      <ShareProjectButton
        projectId={projectId}
        projectName={projectName}
        projectTagline={projectTagline}
        openRoles={openRoles}
        compact
      />

      <Link
        href={`/p/${projectId}`}
        target="_blank"
        className="inline-flex h-9 items-center gap-1.5 px-1 text-sm font-medium text-[var(--bc-muted)] transition-colors hover:text-[var(--bc-ink)]"
      >
        {en ? "Public link" : "Publiczny link"}
        <ExternalLink className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

function ProjectSection({
  title,
  children,
  first = false,
}: {
  title: string;
  children: React.ReactNode;
  first?: boolean;
}) {
  return (
    <section className={`border-b border-[var(--bc-line)] pb-8 ${first ? "pt-0" : "pt-8"}`}>
      <h2 className="mb-4 text-[19px] font-semibold leading-6 tracking-[-0.01em] text-[var(--bc-ink)]">{title}</h2>
      {children}
    </section>
  );
}

function SideSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-[var(--bc-line)] pb-6">
      <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--bc-faint)]">{title}</h2>
      {children}
    </section>
  );
}

function ExternalProjectLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="-mx-2 flex min-h-9 items-center justify-between gap-2 rounded-[5px] px-2 text-[var(--bc-muted)] transition-colors hover:bg-[var(--bc-surface-hover)] hover:text-[var(--bc-ink)]"
    >
      <span>{label}</span>
      <ExternalLink className="h-3.5 w-3.5" />
    </a>
  );
}

function projectUpdateKindLabel(kind: keyof typeof PROJECT_UPDATE_KIND_LABELS, locale: AppLocale) {
  if (locale === "pl") return PROJECT_UPDATE_KIND_LABELS[kind];
  const english: Record<keyof typeof PROJECT_UPDATE_KIND_LABELS, string> = {
    PROGRESS: "Progress",
    ROLE: "Team / recruiting",
    MILESTONE: "Milestone",
    LAUNCH: "Launch / demo",
  };
  return english[kind];
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid min-h-9 grid-cols-[92px_minmax(0,1fr)] items-start gap-3 py-1.5">
      <dt className="text-[12px] leading-5 text-[var(--bc-faint)]">{label}</dt>
      <dd className="text-sm font-medium leading-5 text-[var(--bc-ink)]">{value}</dd>
    </div>
  );
}
