#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const patchRoot = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const repoArgIndex = args.indexOf("--repo");
const repo = path.resolve(repoArgIndex >= 0 ? args[repoArgIndex + 1] : process.cwd());
const backupRoot = path.join(repo, ".buildcrew-collaboration-backup-20260901");
const checkOnly = args.includes("--check");

function fail(message) {
  console.error(`\n[BuildCrew patch] ${message}\n`);
  process.exit(1);
}

if (!fs.existsSync(path.join(repo, "package.json")) || !fs.existsSync(path.join(repo, "src", "db", "schema.ts"))) {
  fail(`Nie wygląda to na katalog repo BuildCrew: ${repo}\nUżyj: node apply-buildcrew-collaboration-patch.mjs --repo "C:\\sciezka\\do\\buildcrew"`);
}

function abs(rel) { return path.join(repo, rel); }
function ensureDir(file) { fs.mkdirSync(path.dirname(file), { recursive: true }); }
function backup(rel) {
  const src = abs(rel);
  const dst = path.join(backupRoot, rel);
  if (!fs.existsSync(dst)) {
    ensureDir(dst);
    fs.copyFileSync(src, dst);
  }
}
function edit(rel, transform) {
  const file = abs(rel);
  if (!fs.existsSync(file)) fail(`Brak oczekiwanego pliku: ${rel}`);
  const before = fs.readFileSync(file, "utf8");
  const after = transform(before);
  if (after === before) {
    console.log(`• ${rel}: bez zmian / już zastosowane`);
    return;
  }
  // 15) Public username profile
edit("src/app/u/[username]/page.tsx", (s) => {
  const rel = "src/app/u/[username]/page.tsx";
  s = replaceOnce(s, 'import { UserRoleBadge } from "@/components/ui/user-role-badge";\n', 'import { UserRoleBadge } from "@/components/ui/user-role-badge";\nimport { CollaborationTypeBadge } from "@/components/collaboration/collaboration-type-badge";\n', rel, 'CollaborationTypeBadge');
  s = replaceOnce(s,
    '          <p className="text-sm text-[var(--bc-muted)]">{profile.lookingFor.length ? profile.lookingFor.map((item) => labels.lookingFor[item]).join(" · ") : "-"}</p>\n',
    '          <p className="text-sm text-[var(--bc-muted)]">{profile.lookingFor.length ? profile.lookingFor.map((item) => labels.lookingFor[item]).join(" · ") : "-"}</p>\n          {profile.collaborationPreferences.length ? <div className="mt-3 flex flex-wrap gap-1.5">{profile.collaborationPreferences.map((type) => <CollaborationTypeBadge key={type} type={type} locale={locale} />)}</div> : null}\n', rel,
    'profile.collaborationPreferences.length ? <div className="mt-3 flex flex-wrap gap-1.5"'
  );
  return s;
});

if (checkOnly) {
    console.log(`✓ ${rel}: preflight OK`);
    return;
  }
  backup(rel);
  fs.writeFileSync(file, after, "utf8");
  console.log(`✓ ${rel}`);
}
function replaceOnce(source, needle, replacement, rel, marker) {
  if (marker && source.includes(marker)) return source;
  if (!source.includes(needle)) fail(`Nie znalazłem oczekiwanego fragmentu w ${rel}. Repo prawdopodobnie zmieniło się względem main z 2026-09-01.`);
  return source.replace(needle, replacement);
}
function copyOverlay(rel) {
  const source = path.join(patchRoot, rel);
  const target = abs(rel);
  if (!fs.existsSync(source)) fail(`Brak pliku patcha: ${rel}`);
  if (checkOnly) { console.log(`✓ ${rel}: overlay gotowy`); return; }
  if (fs.existsSync(target)) {
    const existing = fs.readFileSync(target, "utf8");
    const desired = fs.readFileSync(source, "utf8");
    if (existing === desired) { console.log(`• ${rel}: już istnieje`); return; }
    backup(rel);
  }
  ensureDir(target);
  fs.copyFileSync(source, target);
  console.log(`+ ${rel}`);
}

console.log(`\nBuildCrew collaboration patch${checkOnly ? " (preflight)" : ""} → ${repo}\n`);
if (!checkOnly) fs.mkdirSync(backupRoot, { recursive: true });

copyOverlay("src/lib/collaboration-types.ts");
copyOverlay("src/components/collaboration/collaboration-type-badge.tsx");
copyOverlay("database/migrations/20260901_collaboration_types.sql");

// 1) Database schema
edit("src/db/schema.ts", (s) => {
  const rel = "src/db/schema.ts";
  s = replaceOnce(
    s,
    'export type LookingFor = (typeof lookingForEnum)[number];\n',
    'export type LookingFor = (typeof lookingForEnum)[number];\nexport const collaborationTypeEnum = ["HOBBY", "OPEN_SOURCE", "PORTFOLIO", "PAID", "JOB", "INTERNSHIP", "COFOUNDER", "EQUITY"] as const;\nexport type CollaborationType = (typeof collaborationTypeEnum)[number];\n',
    rel,
    'export const collaborationTypeEnum = ["HOBBY"',
  );
  s = replaceOnce(
    s,
    '  lookingFor: text("looking_for").array().$type<LookingFor[]>().notNull().default(sql`\'{}\'::text[]`),\n  goals:',
    '  lookingFor: text("looking_for").array().$type<LookingFor[]>().notNull().default(sql`\'{}\'::text[]`),\n  collaborationPreferences: text("collaboration_preferences").array().$type<CollaborationType[]>().notNull().default(sql`\'{}\'::text[]`),\n  goals:',
    rel,
    'collaborationPreferences: text("collaboration_preferences")',
  );
  s = replaceOnce(
    s,
    '  collaborationMode: text("collaboration_mode").$type<CollaborationMode>(),\n  projectLanguage:',
    '  collaborationMode: text("collaboration_mode").$type<CollaborationMode>(),\n  collaborationType: text("collaboration_type").$type<CollaborationType>(),\n  compensationDetails: text("compensation_details"),\n  projectLanguage:',
    rel,
    'collaborationType: text("collaboration_type")',
  );
  s = replaceOnce(
    s,
    '}, (t) => [index("projects_owner_idx").on(t.ownerId), index("projects_lifecycle_idx").on(t.lifecycleStatus, t.updatedAt)]);',
    '}, (t) => [index("projects_owner_idx").on(t.ownerId), index("projects_lifecycle_idx").on(t.lifecycleStatus, t.updatedAt), index("projects_collaboration_type_idx").on(t.collaborationType)]);',
    rel,
    'index("projects_collaboration_type_idx").on(t.collaborationType)'
  );
  return s;
});

// 2) Validation
edit("src/lib/validations.ts", (s) => {
  const rel = "src/lib/validations.ts";
  s = replaceOnce(s, '  characterEnum,\n', '  characterEnum,\n  collaborationTypeEnum,\n', rel, '  collaborationTypeEnum,\n');
  s = replaceOnce(
    s,
    '  skills: z.array(z.string().trim().min(1).max(40)).min(1, "Choose at least one skill.").max(8, "Choose up to eight skills for now."),\n  lookingFor: z.array(z.enum(lookingForEnum)).min(1, "Choose at least one option.").max(8),\n});',
    '  skills: z.array(z.string().trim().min(1).max(40)).min(1, "Choose at least one skill.").max(8, "Choose up to eight skills for now."),\n  lookingFor: z.array(z.enum(lookingForEnum)).min(1, "Choose at least one option.").max(8),\n  collaborationPreferences: z.array(z.enum(collaborationTypeEnum)).min(1, "Choose at least one collaboration type.").max(8),\n});',
    rel,
    '  collaborationPreferences: z.array(z.enum(collaborationTypeEnum)).min(1, \"Choose at least one collaboration type.\").max(8),',
  );
  // marker above is not unique enough for idempotency; only replace if property absent in quick schema.
  if (!/quickOnboardingSchema[\s\S]*?collaborationPreferences:[\s\S]*?\n\}\);/.test(s)) {
    fail(`Nie udało się dodać collaborationPreferences do quickOnboardingSchema w ${rel}`);
  }
  s = replaceOnce(
    s,
    '  goals: z.array(z.enum(goalEnum)).default([]),\n  lookingFor: z.array(z.enum(lookingForEnum)).min(1, "Choose at least one option."),\n  githubUrl:',
    '  goals: z.array(z.enum(goalEnum)).default([]),\n  lookingFor: z.array(z.enum(lookingForEnum)).min(1, "Choose at least one option."),\n  collaborationPreferences: z.array(z.enum(collaborationTypeEnum)).default([]),\n  githubUrl:',
    rel,
    '  collaborationPreferences: z.array(z.enum(collaborationTypeEnum)).default([]),',
  );
  s = replaceOnce(
    s,
    '}).extend({\n  lookingFor: z.array(z.enum(lookingForEnum)).min(1, "Choose at least one option."),\n  bio:',
    '}).extend({\n  lookingFor: z.array(z.enum(lookingForEnum)).min(1, "Choose at least one option."),\n  collaborationPreferences: z.array(z.enum(collaborationTypeEnum)).min(1, "Choose at least one collaboration type."),\n  bio:',
    rel,
    'collaborationPreferences: z.array(z.enum(collaborationTypeEnum)).min(1, "Choose at least one collaboration type.")',
  );
  s = replaceOnce(
    s,
    '  commitment: z.enum(commitmentEnum),\n  collaborationMode: z.enum(collaborationModeEnum),\n  projectLanguage:',
    '  commitment: z.enum(commitmentEnum),\n  collaborationMode: z.enum(collaborationModeEnum),\n  collaborationType: z.enum(collaborationTypeEnum),\n  compensationDetails: z.string().trim().max(240).optional().or(z.literal("")),\n  projectLanguage:',
    rel,
    '  collaborationType: z.enum(collaborationTypeEnum),\n  compensationDetails:',
  );
  s = replaceOnce(
    s,
    'export const projectInternationalSettingsSchema = z.object({\n  projectLanguage:',
    'export const projectInternationalSettingsSchema = z.object({\n  collaborationType: z.enum(collaborationTypeEnum).optional(),\n  compensationDetails: z.string().trim().max(240).optional().or(z.literal("")),\n  projectLanguage:',
    rel,
    'projectInternationalSettingsSchema = z.object({\n  collaborationType: z.enum(collaborationTypeEnum).optional(),',
  );
  return s;
});

// 3) Profile actions
edit("src/server/actions/profile.ts", (s) => {
  const rel = "src/server/actions/profile.ts";
  s = replaceOnce(s,
    '        lookingFor: data.lookingFor,\n        avatarEmoji:',
    '        lookingFor: data.lookingFor,\n        collaborationPreferences: data.collaborationPreferences,\n        avatarEmoji:', rel,
    '        collaborationPreferences: data.collaborationPreferences,\n        avatarEmoji:'
  );
  s = replaceOnce(s,
    '          disciplines: data.disciplines,\n          lookingFor: data.lookingFor,\n          onboardingCompleted:',
    '          disciplines: data.disciplines,\n          lookingFor: data.lookingFor,\n          collaborationPreferences: data.collaborationPreferences,\n          onboardingCompleted:', rel,
    '          collaborationPreferences: data.collaborationPreferences,\n          onboardingCompleted:'
  );
  s = replaceOnce(s,
    '      workModePreference: data.workModePreference ?? "FLEXIBLE",\n      lookingFor: data.lookingFor,\n      goals:',
    '      workModePreference: data.workModePreference ?? "FLEXIBLE",\n      lookingFor: data.lookingFor,\n      collaborationPreferences: data.collaborationPreferences,\n      goals:', rel,
    '      collaborationPreferences: data.collaborationPreferences,\n      goals:'
  );
  return s;
});

// 4) Onboarding
edit("src/components/onboarding/onboarding-wizard.tsx", (s) => {
  const rel = "src/components/onboarding/onboarding-wizard.tsx";
  s = replaceOnce(s, 'import { LOOKING_FOR_OPTIONS } from "@/lib/constants";\n', 'import { LOOKING_FOR_OPTIONS } from "@/lib/constants";\nimport { COLLABORATION_TYPE_OPTIONS, collaborationTypeCopy } from "@/lib/collaboration-types";\n', rel, 'COLLABORATION_TYPE_OPTIONS, collaborationTypeCopy');
  s = replaceOnce(s, 'import type { LookingFor, ProfileDiscipline, RoleType } from "@/db/schema";', 'import type { CollaborationType, LookingFor, ProfileDiscipline, RoleType } from "@/db/schema";', rel, 'CollaborationType, LookingFor');
  s = replaceOnce(s, '  lookingFor: LookingFor[];\n};', '  lookingFor: LookingFor[];\n  collaborationPreferences: CollaborationType[];\n};', rel, '  collaborationPreferences: CollaborationType[];');
  s = replaceOnce(s, '  lookingFor: [],\n};', '  lookingFor: [],\n  collaborationPreferences: [],\n};', rel, '  collaborationPreferences: [],');
  s = replaceOnce(s, '    return form.lookingFor.length >= 1;\n', '    return form.lookingFor.length >= 1 && form.collaborationPreferences.length >= 1;\n', rel, 'form.lookingFor.length >= 1 && form.collaborationPreferences.length >= 1');
  s = replaceOnce(s, '        lookingFor: form.lookingFor,\n      });', '        lookingFor: form.lookingFor,\n        collaborationPreferences: form.collaborationPreferences,\n      });', rel, '        collaborationPreferences: form.collaborationPreferences,');
  const onboardingGrid = `            <div className="grid gap-2 sm:grid-cols-2">\n              {LOOKING_FOR_OPTIONS.map((option) => (\n                <CheckTile\n                  key={option}\n                  checked={form.lookingFor.includes(option)}\n                  label={labels.lookingFor[option]}\n                  onChange={() => setForm((current) => ({ ...current, lookingFor: toggleValue(current.lookingFor, option) }))}\n                />\n              ))}\n            </div>\n`;
  const onboardingGridNew = onboardingGrid + `            <div className="mt-6 border-t border-[var(--bc-line)] pt-5">\n              <p className="text-[13px] font-semibold text-[var(--bc-ink)]">{copy("Jakiej formy współpracy szukasz?", "What kind of collaboration are you looking for?")}</p>\n              <p className="mt-1 text-[12px] leading-5 text-[var(--bc-muted)]">{copy("To rozdziela hobby i portfolio od płatnych zleceń, pracy, stażu i współpracy founderskiej.", "This keeps hobby and portfolio projects separate from paid work, jobs, internships and founder collaboration.")}</p>\n              <div className="mt-3 grid gap-2 sm:grid-cols-2">\n                {COLLABORATION_TYPE_OPTIONS.map((option) => {\n                  const item = collaborationTypeCopy(option, locale);\n                  return (\n                    <CheckTile\n                      key={option}\n                      checked={form.collaborationPreferences.includes(option)}\n                      label={\`${'${item.label}'} — ${'${item.description}'}\`}\n                      onChange={() => setForm((current) => ({ ...current, collaborationPreferences: toggleValue(current.collaborationPreferences, option) }))}\n                    />\n                  );\n                })}\n              </div>\n            </div>\n`;
  s = replaceOnce(s, onboardingGrid, onboardingGridNew, rel, 'Jakiej formy współpracy szukasz?');
  return s;
});

// 5) Profile edit + initial data
edit("src/components/profile/profile-edit-form.tsx", (s) => {
  const rel = "src/components/profile/profile-edit-form.tsx";
  s = replaceOnce(s, 'import { labelsFor } from "@/lib/constants-i18n";\n', 'import { labelsFor } from "@/lib/constants-i18n";\nimport { COLLABORATION_TYPE_OPTIONS, collaborationTypeCopy } from "@/lib/collaboration-types";\n', rel, 'COLLABORATION_TYPE_OPTIONS, collaborationTypeCopy');
  s = replaceOnce(s, 'import type { Commitment, Goal, Level, LookingFor, ProfileDiscipline, RoleType, WorkModePreference } from "@/db/schema";', 'import type { CollaborationType, Commitment, Goal, Level, LookingFor, ProfileDiscipline, RoleType, WorkModePreference } from "@/db/schema";', rel, 'CollaborationType, Commitment');
  s = replaceOnce(s, '  lookingFor: LookingFor[];\n  githubUrl:', '  lookingFor: LookingFor[];\n  collaborationPreferences: CollaborationType[];\n  githubUrl:', rel, '  collaborationPreferences: CollaborationType[];');
  const anchor = '            <div className="mt-5 grid gap-4 md:grid-cols-2">\n';
  const block = `            <div className="mt-5 rounded-[9px] border border-[var(--bc-line)] p-4">\n              <p className="text-sm font-medium">{copy("Forma współpracy", "Collaboration type")}</p>\n              <p className="mt-1 text-[12px] leading-5 text-[var(--bc-muted)]">{copy("Zaznacz wprost, czy interesuje Cię hobby bez wynagrodzenia, płatne projekty, praca, staż lub współpraca founderska.", "Be explicit about whether you want unpaid hobby work, paid projects, a job, internship or founder collaboration.")}</p>\n              <div className="mt-3 grid gap-1 sm:grid-cols-2">\n                {COLLABORATION_TYPE_OPTIONS.map((value) => <CheckRow key={value} checked={form.collaborationPreferences.includes(value)} label={collaborationTypeCopy(value, locale).label} onChange={() => setForm((f) => ({ ...f, collaborationPreferences: toggleValue(f.collaborationPreferences, value) }))} />)}\n              </div>\n            </div>\n` + anchor;
  s = replaceOnce(s, anchor, block, rel, 'Zaznacz wprost, czy interesuje Cię hobby bez wynagrodzenia');
  s = replaceOnce(s,
    'disabled={pending || form.disciplines.length === 0 || form.skills.length === 0 || form.lookingFor.length === 0 || form.languages.length === 0}',
    'disabled={pending || form.disciplines.length === 0 || form.skills.length === 0 || form.lookingFor.length === 0 || form.collaborationPreferences.length === 0 || form.languages.length === 0}',
    rel,
    'form.collaborationPreferences.length === 0 || form.languages.length === 0'
  );
  return s;
});
edit("src/app/(app)/profile/page.tsx", (s) => replaceOnce(
  s,
  '            lookingFor: profile.lookingFor,\n            githubUrl:',
  '            lookingFor: profile.lookingFor,\n            collaborationPreferences: profile.collaborationPreferences,\n            githubUrl:',
  'src/app/(app)/profile/page.tsx',
  '            collaborationPreferences: profile.collaborationPreferences,'
));

// 6) Project wizard
edit("src/components/projects/project-wizard.tsx", (s) => {
  const rel = "src/components/projects/project-wizard.tsx";
  s = replaceOnce(s, 'import { labelsFor } from "@/lib/constants-i18n";\n', 'import { labelsFor } from "@/lib/constants-i18n";\nimport { COLLABORATION_TYPE_OPTIONS, collaborationTypeCopy } from "@/lib/collaboration-types";\n', rel, 'COLLABORATION_TYPE_OPTIONS, collaborationTypeCopy');
  s = replaceOnce(s, '  Character,\n  CollaborationMode,', '  Character,\n  CollaborationType,\n  CollaborationMode,', rel, '  CollaborationType,\n  CollaborationMode,');
  s = replaceOnce(s, '  collaborationMode: CollaborationMode | "";\n  collaborationPace:', '  collaborationMode: CollaborationMode | "";\n  collaborationType: CollaborationType | "";\n  compensationDetails: string;\n  collaborationPace:', rel, '  collaborationType: CollaborationType | "";');
  s = replaceOnce(s, '  collaborationMode: "REMOTE",\n  collaborationPace:', '  collaborationMode: "REMOTE",\n  collaborationType: "",\n  compensationDetails: "",\n  collaborationPace:', rel, '  collaborationType: "",\n  compensationDetails: "",');
  s = replaceOnce(s,
    'return Boolean(form.commitment && form.collaborationMode && form.collaborationPace && form.duration && form.projectLanguage && form.marketScope) && form.character.length >= 1 && form.needs.length >= 1;',
    'return Boolean(form.commitment && form.collaborationMode && form.collaborationType && form.collaborationPace && form.duration && form.projectLanguage && form.marketScope) && form.character.length >= 1 && form.needs.length >= 1;',
    rel,
    'form.collaborationMode && form.collaborationType && form.collaborationPace'
  );
  s = replaceOnce(s, '      collaborationMode: form.collaborationMode as CollaborationMode,\n      projectLanguage:', '      collaborationMode: form.collaborationMode as CollaborationMode,\n      collaborationType: form.collaborationType as CollaborationType,\n      compensationDetails: form.compensationDetails.trim(),\n      projectLanguage:', rel, '      collaborationType: form.collaborationType as CollaborationType,');
  s = replaceOnce(s,
    '    if (form.roles.some((role) => role.skills.length === 0)) hints.push(copy("Dodaj technologie lub umiejętności do ról, żeby poprawić przyszłe dopasowania.", "Add technologies or skills to open roles to improve future matching."));\n    return hints;',
    '    if (form.roles.some((role) => role.skills.length === 0)) hints.push(copy("Dodaj technologie lub umiejętności do ról, żeby poprawić przyszłe dopasowania.", "Add technologies or skills to open roles to improve future matching."));\n    if (["PAID", "JOB", "INTERNSHIP", "COFOUNDER", "EQUITY"].includes(form.collaborationType) && !form.compensationDetails.trim()) hints.push(copy("Dopisz warunki finansowe lub udziałowe — nawet krótkie „do ustalenia” jest lepsze niż brak informacji.", "Add compensation or equity terms — even a short ‘to be agreed’ is better than no information."));\n    return hints;',
    rel,
    'Dopisz warunki finansowe lub udziałowe'
  );
  const stepAnchor = '      subtitle={copy("Te dane pomagają odsiać niedopasowania czasowe i organizacyjne.", "These details help filter out mismatches in time commitment and working style.")}\n    >\n      <div className="grid gap-5 sm:grid-cols-2">';
  const stepReplacement = '      subtitle={copy("Te dane pomagają odsiać niedopasowania czasowe i organizacyjne.", "These details help filter out mismatches in time commitment and working style.")}\n    >\n      <Field label={copy("Forma współpracy", "Collaboration type")} required description={copy("Ta informacja jest publiczna. Nie mieszamy hobby bez wynagrodzenia z płatną współpracą i normalną pracą.", "This is public. Unpaid hobby collaboration is kept separate from paid work and regular jobs.")}>\n        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">\n          {COLLABORATION_TYPE_OPTIONS.map((type) => {\n            const item = collaborationTypeCopy(type, locale);\n            return <button key={type} type="button" onClick={() => setForm((current) => ({ ...current, collaborationType: type }))} className={cn("rounded-[8px] border p-3 text-left transition-colors", form.collaborationType === type ? "border-[var(--bc-accent-strong)] bg-[var(--bc-accent-soft)]" : "border-[var(--bc-line)] bg-[var(--bc-surface-subtle)] hover:border-[var(--bc-line-strong)]")}><span className="block text-[12px] font-semibold text-[var(--bc-ink)]">{item.label}</span><span className="mt-1 block text-[11px] leading-4 text-[var(--bc-muted)]">{item.description}</span></button>;\n          })}\n        </div>\n      </Field>\n      {form.collaborationType ? <Field label={copy("Warunki / wynagrodzenie", "Terms / compensation")} description={collaborationTypeCopy(form.collaborationType, locale).compensationHint}><Input value={form.compensationDetails} onChange={(event) => setForm((current) => ({ ...current, compensationDetails: event.target.value }))} maxLength={240} placeholder={copy("np. bez wynagrodzenia / 70–100 zł/h / 1 000 zł za etap / equity do ustalenia", "e.g. unpaid / €20–30h / €500 per milestone / equity to be agreed")} /></Field> : null}\n      <div className="grid gap-5 sm:grid-cols-2">';
  s = replaceOnce(s, stepAnchor, stepReplacement, rel, 'Nie mieszamy hobby bez wynagrodzenia');
  s = replaceOnce(s,
    '{copy("BuildCrew pomaga znaleźć współtwórców. Ustalenia dotyczące wynagrodzenia, udziałów, praw do kodu i odpowiedzialności ustalacie bezpośrednio między sobą.", "BuildCrew helps you find collaborators. Compensation, equity, code ownership and responsibilities are agreements you make directly with each other.")}',
    '{copy("Typ współpracy jest widoczny publicznie, żeby nikt nie dowiadywał się dopiero po kontakcie, że projekt jest bez wynagrodzenia. Szczegóły umowy, udziałów, praw do kodu i odpowiedzialności nadal ustalacie bezpośrednio między sobą.", "The collaboration type is public so nobody learns only after reaching out that a project is unpaid. Contract, equity, code ownership and responsibility details are still agreed directly between you.")}',
    rel,
    'Typ współpracy jest widoczny publicznie'
  );
  s = replaceOnce(s,
    '          <span>{form.commitment ? labels.commitments[form.commitment] : copy("Czas", "Time")}</span>\n        </div>',
    '          <span>{form.commitment ? labels.commitments[form.commitment] : copy("Czas", "Time")}</span>\n          {form.collaborationType ? <><span>·</span><span>{collaborationTypeCopy(form.collaborationType, locale).label}</span></> : null}\n        </div>',
    rel,
    'collaborationTypeCopy(form.collaborationType, locale).label'
  );
  s = replaceOnce(s,
    '        <p className="mt-2 max-w-3xl text-[15px] leading-6 text-[var(--bc-muted)]">{form.tagline || copy("Krótki opis projektu.", "Short project description.")}</p>\n        <p className="mt-5',
    '        <p className="mt-2 max-w-3xl text-[15px] leading-6 text-[var(--bc-muted)]">{form.tagline || copy("Krótki opis projektu.", "Short project description.")}</p>\n        {form.collaborationType ? <p className="mt-3 text-[13px] font-medium text-[var(--bc-ink)]">{collaborationTypeCopy(form.collaborationType, locale).label}{form.compensationDetails ? ` · ${form.compensationDetails}` : ""}</p> : null}\n        <p className="mt-5',
    rel,
    'form.compensationDetails ? ` · ${form.compensationDetails}`'
  );
  return s;
});

// 7) Project create/update server actions
edit("src/server/actions/projects.ts", (s) => {
  const rel = "src/server/actions/projects.ts";
  s = replaceOnce(s,
    '      collaborationMode: data.collaborationMode,\n      projectLanguage:',
    '      collaborationMode: data.collaborationMode,\n      collaborationType: data.collaborationType,\n      compensationDetails: data.compensationDetails || null,\n      projectLanguage:', rel,
    '      collaborationType: data.collaborationType,\n      compensationDetails: data.compensationDetails || null,'
  );
  s = replaceOnce(s,
    '  await db.update(projects).set({\n    projectLanguage: data.projectLanguage,',
    '  await db.update(projects).set({\n    ...(data.collaborationType ? { collaborationType: data.collaborationType, compensationDetails: data.compensationDetails || null } : {}),\n    projectLanguage: data.projectLanguage,', rel,
    '...(data.collaborationType ? { collaborationType: data.collaborationType, compensationDetails: data.compensationDetails || null } : {})'
  );
  return s;
});

// 8) Project discovery/filtering
edit("src/server/data/projects.ts", (s) => {
  const rel = "src/server/data/projects.ts";
  s = replaceOnce(s, '  type Commitment,\n', '  type CollaborationType,\n  type Commitment,\n', rel, '  type CollaborationType,\n  type Commitment,');
  s = replaceOnce(s, 'export type ProjectFilters = {\n  role?:', 'export type ProjectFilters = {\n  collaborationType?: CollaborationType;\n  role?:', rel, '  collaborationType?: CollaborationType;');
  s = replaceOnce(s, '  if (filters.stage) conditions.push(eq(projects.stage, filters.stage));', '  if (filters.collaborationType) conditions.push(eq(projects.collaborationType, filters.collaborationType));\n  if (filters.stage) conditions.push(eq(projects.stage, filters.stage));', rel, 'filters.collaborationType) conditions.push');
  return s;
});

edit("src/app/(app)/projects/page.tsx", (s) => {
  const rel = "src/app/(app)/projects/page.tsx";
  s = replaceOnce(s, 'import { labelsFor } from "@/lib/constants-i18n";\n', 'import { labelsFor } from "@/lib/constants-i18n";\nimport { COLLABORATION_TYPE_OPTIONS, collaborationTypeCopy } from "@/lib/collaboration-types";\n', rel, 'COLLABORATION_TYPE_OPTIONS, collaborationTypeCopy');
  s = replaceOnce(s, 'import type { Commitment, Level, ProjectMarketScope, ProjectNeed, RoleType, Stage } from "@/db/schema";', 'import type { CollaborationType, Commitment, Level, ProjectMarketScope, ProjectNeed, RoleType, Stage } from "@/db/schema";', rel, 'CollaborationType, Commitment');
  s = replaceOnce(s, '    listProjects({\n      role:', '    listProjects({\n      collaborationType: params.collaboration as CollaborationType | undefined,\n      role:', rel, 'collaborationType: params.collaboration as CollaborationType');
  s = replaceOnce(s,
    '        workModePreference: myProfile.workModePreference,\n      }, {\n        commitment:',
    '        workModePreference: myProfile.workModePreference,\n        collaborationPreferences: myProfile.collaborationPreferences,\n      }, {\n        commitment:', rel,
    '        collaborationPreferences: myProfile.collaborationPreferences,'
  );
  s = replaceOnce(s, '        collaborationMode: project.collaborationMode,\n        projectLanguage:', '        collaborationMode: project.collaborationMode,\n        collaborationType: project.collaborationType,\n        projectLanguage:', rel, '        collaborationType: project.collaborationType,');
  s = replaceOnce(s,
    'subtitle={en ? "Discover projects, ideas and teams looking for people with your skills." : "Odkrywaj projekty, pomysły i zespoły szukające osób z Twoimi umiejętnościami."}',
    'subtitle={en ? "Choose clearly between unpaid hobby building, paid collaboration, jobs, internships and founder opportunities." : "Wybieraj jasno między hobby bez wynagrodzenia, płatną współpracą, pracą, stażem i rolami founderskimi."}',
    rel,
    'Wybieraj jasno między hobby bez wynagrodzenia'
  );
  s = replaceOnce(s,
    '          filters={[\n            { key: "role",',
    '          filters={[\n            { key: "collaboration", label: en ? "Collaboration" : "Forma współpracy", options: COLLABORATION_TYPE_OPTIONS.map((value) => ({ value, label: collaborationTypeCopy(value, locale).label })) },\n            { key: "role",',
    rel,
    'key: "collaboration", label: en ? "Collaboration"'
  );
  return s;
});

// 9) Project matching
edit("src/lib/project-matching.ts", (s) => {
  const rel = "src/lib/project-matching.ts";
  s = replaceOnce(s, 'import type { Commitment, Level, ProjectLanguage, ProjectMarketScope, RoleType, WorkModePreference } from "@/db/schema";', 'import type { CollaborationType, Commitment, Level, ProjectLanguage, ProjectMarketScope, RoleType, WorkModePreference } from "@/db/schema";', rel, 'CollaborationType, Commitment');
  s = replaceOnce(s, '  workModePreference?: WorkModePreference | null;\n};', '  workModePreference?: WorkModePreference | null;\n  collaborationPreferences?: CollaborationType[];\n};', rel, '  collaborationPreferences?: CollaborationType[];');
  s = replaceOnce(s, '  collaborationMode: "REMOTE" | "HYBRID" | "LOCAL" | null;\n  projectLanguage:', '  collaborationMode: "REMOTE" | "HYBRID" | "LOCAL" | null;\n  collaborationType?: CollaborationType | null;\n  projectLanguage:', rel, '  collaborationType?: CollaborationType | null;');
  s = replaceOnce(s,
    '  const reasons: string[] = [];\n  const roleMatches =',
    '  const reasons: string[] = [];\n  if (project.collaborationType && (builder.collaborationPreferences?.length ?? 0) > 0) {\n    if (builder.collaborationPreferences!.includes(project.collaborationType)) {\n      score += 15;\n      reasons.push(en ? "The collaboration model matches what you are open to" : "Forma współpracy pasuje do Twoich preferencji");\n    } else {\n      score = Math.max(0, score - 20);\n    }\n  }\n  const roleMatches =', rel,
    'The collaboration model matches what you are open to'
  );
  return s;
});

// 10) Project cards and project pages
edit("src/components/projects/project-card.tsx", (s) => {
  const rel = "src/components/projects/project-card.tsx";
  s = replaceOnce(s, 'import { TechnologyStack } from "@/components/ui/technology-badge";\n', 'import { TechnologyStack } from "@/components/ui/technology-badge";\nimport { CollaborationTypeBadge } from "@/components/collaboration/collaboration-type-badge";\n', rel, 'CollaborationTypeBadge');
  s = replaceOnce(s, 'import type { Character, Commitment,', 'import type { Character, CollaborationType, Commitment,', rel, 'Character, CollaborationType, Commitment');
  s = replaceOnce(s, '  commitment: Commitment | null;\n  technologies:', '  commitment: Commitment | null;\n  collaborationType?: CollaborationType | null;\n  compensationDetails?: string | null;\n  technologies:', rel, '  collaborationType?: CollaborationType | null;');
  s = replaceOnce(s,
    '                  {labels.stages[project.stage]}\n                </span>\n                {score !== null ?',
    '                  {labels.stages[project.stage]}\n                </span>\n                {project.collaborationType ? <CollaborationTypeBadge type={project.collaborationType} locale={locale} /> : null}\n                {score !== null ?', rel,
    'project.collaborationType ? <CollaborationTypeBadge'
  );
  s = replaceOnce(s,
    '              <p className="bc-truncate-2 mt-2.5',
    '              {project.compensationDetails ? <p className="mt-2 text-[11px] font-medium text-[var(--bc-ink)]">{project.compensationDetails}</p> : null}\n              <p className="bc-truncate-2 mt-2.5', rel,
    'project.compensationDetails ? <p className="mt-2'
  );
  return s;
});

edit("src/app/(app)/projects/[id]/page.tsx", (s) => {
  const rel = "src/app/(app)/projects/[id]/page.tsx";
  s = replaceOnce(s, 'import { TechnologyStack } from "@/components/ui/technology-badge";\n', 'import { TechnologyStack } from "@/components/ui/technology-badge";\nimport { CollaborationTypeBadge } from "@/components/collaboration/collaboration-type-badge";\nimport { collaborationTypeLabel } from "@/lib/collaboration-types";\n', rel, 'CollaborationTypeBadge');
  s = replaceOnce(s, '                <Badge variant="secondary">{labels.stages[project.stage]}</Badge>\n', '                <Badge variant="secondary">{labels.stages[project.stage]}</Badge>\n                {project.collaborationType ? <CollaborationTypeBadge type={project.collaborationType} locale={locale} /> : null}\n', rel, 'project.collaborationType ? <CollaborationTypeBadge');
  s = replaceOnce(s,
    '               {project.collaborationMode ? <Detail label={en ? "Mode" : "Tryb pracy"} value={labels.collaborationModes[project.collaborationMode]} /> : null}\n',
    '               {project.collaborationMode ? <Detail label={en ? "Mode" : "Tryb pracy"} value={labels.collaborationModes[project.collaborationMode]} /> : null}\n               {project.collaborationType ? <Detail label={en ? "Collaboration" : "Forma współpracy"} value={collaborationTypeLabel(project.collaborationType, locale)} /> : null}\n               {project.compensationDetails ? <Detail label={en ? "Terms" : "Warunki"} value={project.compensationDetails} /> : null}\n', rel,
    'label={en ? "Collaboration" : "Forma współpracy"}'
  );
  return s;
});

edit("src/app/p/[id]/page.tsx", (s) => {
  const rel = "src/app/p/[id]/page.tsx";
  s = replaceOnce(s, 'import { TechnologyStack } from "@/components/ui/technology-badge";\n', 'import { TechnologyStack } from "@/components/ui/technology-badge";\nimport { CollaborationTypeBadge } from "@/components/collaboration/collaboration-type-badge";\nimport { collaborationTypeLabel } from "@/lib/collaboration-types";\n', rel, 'CollaborationTypeBadge');
  s = replaceOnce(s,
    '                  {project.commitment ? <Badge variant="outline">{labels.commitments[project.commitment]}</Badge> : null}\n',
    '                  {project.commitment ? <Badge variant="outline">{labels.commitments[project.commitment]}</Badge> : null}\n                  {project.collaborationType ? <CollaborationTypeBadge type={project.collaborationType} locale={locale} /> : null}\n', rel,
    'project.collaborationType ? <CollaborationTypeBadge type={project.collaborationType} locale={locale}'
  );
  s = replaceOnce(s,
    '<p className="mt-1 text-sm text-neutral-500">{en ? "This is not a job listing - it is for people who want to co-build the project." : "To nie jest oferta pracy - szukamy osób, które chcą współtworzyć projekt."}</p>',
    '<p className="mt-1 text-sm text-neutral-500">{project.collaborationType ? (en ? `Collaboration model: ${collaborationTypeLabel(project.collaborationType, locale)}.${project.compensationDetails ? ` ${project.compensationDetails}` : ""}` : `Forma współpracy: ${collaborationTypeLabel(project.collaborationType, locale)}.${project.compensationDetails ? ` ${project.compensationDetails}` : ""}`) : (en ? "The collaboration model has not been specified yet." : "Forma współpracy nie została jeszcze określona.")}</p>', rel,
    'The collaboration model has not been specified yet.'
  );
  s = replaceOnce(s,
    '                {project.collaborationMode ? <PublicDetail label={en ? "Mode" : "Tryb pracy"} value={labels.collaborationModes[project.collaborationMode]} /> : null}\n',
    '                {project.collaborationMode ? <PublicDetail label={en ? "Mode" : "Tryb pracy"} value={labels.collaborationModes[project.collaborationMode]} /> : null}\n                {project.collaborationType ? <PublicDetail label={en ? "Collaboration" : "Forma współpracy"} value={collaborationTypeLabel(project.collaborationType, locale)} /> : null}\n                {project.compensationDetails ? <PublicDetail label={en ? "Terms" : "Warunki"} value={project.compensationDetails} /> : null}\n', rel,
    'PublicDetail label={en ? "Collaboration" : "Forma współpracy"}'
  );
  return s;
});

// 11) Editable discovery settings for existing projects
edit("src/components/projects/project-international-settings.tsx", (s) => {
  const rel = "src/components/projects/project-international-settings.tsx";
  s = replaceOnce(s, 'import { appMessage } from "@/lib/server-copy";\n', 'import { appMessage } from "@/lib/server-copy";\nimport { COLLABORATION_TYPE_OPTIONS, collaborationTypeCopy } from "@/lib/collaboration-types";\n', rel, 'COLLABORATION_TYPE_OPTIONS, collaborationTypeCopy');
  s = replaceOnce(s, 'import type { FundingStage,', 'import type { CollaborationType, FundingStage,', rel, 'CollaborationType, FundingStage');
  s = replaceOnce(s,
    'initial: { projectLanguage: ProjectLanguage;',
    'initial: { collaborationType: CollaborationType | null; compensationDetails: string | null; projectLanguage: ProjectLanguage;', rel,
    'initial: { collaborationType: CollaborationType | null; compensationDetails:'
  );
  s = replaceOnce(s,
    'const [state, setState] = React.useState({ projectLanguage: initial.projectLanguage,',
    'const [state, setState] = React.useState({ collaborationType: initial.collaborationType ?? undefined, compensationDetails: initial.compensationDetails ?? "", projectLanguage: initial.projectLanguage,', rel,
    'collaborationType: initial.collaborationType ?? undefined'
  );
  s = replaceOnce(s,
    '  return <div className="space-y-4">\n    <div><Label>{copy("Język projektu", "Project language")}</Label>',
    '  return <div className="space-y-4">\n    <div><Label>{copy("Forma współpracy", "Collaboration type")}</Label><Select value={state.collaborationType} onValueChange={(value) => setState((current) => ({ ...current, collaborationType: value as CollaborationType }))}><SelectTrigger className="mt-1.5"><SelectValue placeholder={copy("Wybierz formę współpracy", "Choose collaboration type")} /></SelectTrigger><SelectContent>{COLLABORATION_TYPE_OPTIONS.map((value) => <SelectItem key={value} value={value}>{collaborationTypeCopy(value, locale).label}</SelectItem>)}</SelectContent></Select>{state.collaborationType ? <p className="mt-1 text-[11px] leading-4 text-[var(--bc-faint)]">{collaborationTypeCopy(state.collaborationType, locale).description}</p> : <p className="mt-1 text-[11px] leading-4 text-amber-700 dark:text-amber-300">{copy("Uzupełnij to pole, aby jasno oznaczyć projekt.", "Set this field so the project is clearly labeled.")}</p>}</div>\n    <div><Label>{copy("Warunki / wynagrodzenie", "Terms / compensation")}</Label><Input className="mt-1.5" value={state.compensationDetails} onChange={(e) => setState((c) => ({ ...c, compensationDetails: e.target.value }))} maxLength={240} placeholder={state.collaborationType ? collaborationTypeCopy(state.collaborationType, locale).compensationHint : copy("Najpierw wybierz formę współpracy", "Choose collaboration type first")} /></div>\n    <div><Label>{copy("Język projektu", "Project language")}</Label>', rel,
    'collaborationTypeCopy(state.collaborationType, locale).description'
  );
  return s;
});
edit("src/app/(app)/projects/[id]/manage/page.tsx", (s) => replaceOnce(
  s,
  'initial={{ projectLanguage: project.projectLanguage,',
  'initial={{ collaborationType: project.collaborationType, compensationDetails: project.compensationDetails, projectLanguage: project.projectLanguage,',
  'src/app/(app)/projects/[id]/manage/page.tsx',
  'initial={{ collaborationType: project.collaborationType, compensationDetails:'
));

// 12) People discovery + builder cards
edit("src/app/(app)/builders/page.tsx", (s) => {
  const rel = "src/app/(app)/builders/page.tsx";
  s = replaceOnce(s, 'import { labelsFor } from "@/lib/constants-i18n";\n', 'import { labelsFor } from "@/lib/constants-i18n";\nimport { COLLABORATION_TYPE_OPTIONS, collaborationTypeCopy } from "@/lib/collaboration-types";\n', rel, 'COLLABORATION_TYPE_OPTIONS, collaborationTypeCopy');
  s = replaceOnce(s, 'import type { Commitment, Goal,', 'import type { CollaborationType, Commitment, Goal,', rel, 'CollaborationType, Commitment');
  s = replaceOnce(s, '  if (params.group === "work") builders = builders.filter((b) => WORK_INTENTS.some((intent) => b.lookingFor.includes(intent)));\n', '  if (params.group === "work") builders = builders.filter((b) => WORK_INTENTS.some((intent) => b.lookingFor.includes(intent)));\n  if (params.collaboration) builders = builders.filter((b) => b.collaborationPreferences.includes(params.collaboration as CollaborationType));\n', rel, 'params.collaboration) builders = builders.filter');
  s = replaceOnce(s, 'lookingFor: myProfile.lookingFor, languages:', 'lookingFor: myProfile.lookingFor, collaborationPreferences: myProfile.collaborationPreferences, languages:', rel, 'lookingFor: myProfile.lookingFor, collaborationPreferences:');
  s = replaceOnce(s, 'lookingFor: builder.lookingFor, languages:', 'lookingFor: builder.lookingFor, collaborationPreferences: builder.collaborationPreferences, languages:', rel, 'lookingFor: builder.lookingFor, collaborationPreferences:');
  s = replaceOnce(s,
    'subtitle={en ? "Find teammates, co-founders, collaborators and people open to their next professional opportunity." : "Znajdź ludzi do projektu, co-founderów, współtwórców i osoby otwarte na nowe możliwości."}',
    'subtitle={en ? "Find people who want the same kind of collaboration: hobby, paid projects, jobs, internships or founder work." : "Znajdź osoby, które chcą tego samego rodzaju współpracy: hobby, płatnych projektów, pracy, stażu albo wspólnego startupu."}', rel,
    'Znajdź osoby, które chcą tego samego rodzaju współpracy'
  );
  s = replaceOnce(s,
    '          { key: "role", label:',
    '          { key: "collaboration", label: en ? "Collaboration" : "Forma współpracy", options: COLLABORATION_TYPE_OPTIONS.map((value) => ({ value, label: collaborationTypeCopy(value, locale).label })) },\n          { key: "role", label:', rel,
    'key: "collaboration", label: en ? "Collaboration"'
  );
  s = replaceOnce(s,
    'lookingFor: b.lookingFor, languages:',
    'lookingFor: b.lookingFor, collaborationPreferences: b.collaborationPreferences, languages:', rel,
    'lookingFor: b.lookingFor, collaborationPreferences: b.collaborationPreferences'
  );
  return s;
});

edit("src/components/builders/builder-card.tsx", (s) => {
  const rel = "src/components/builders/builder-card.tsx";
  s = replaceOnce(s, 'import { TechnologyStack } from "@/components/ui/technology-badge";\n', 'import { TechnologyStack } from "@/components/ui/technology-badge";\nimport { CollaborationTypeBadge } from "@/components/collaboration/collaboration-type-badge";\n', rel, 'CollaborationTypeBadge');
  s = replaceOnce(s, 'import type { Commitment, Level,', 'import type { CollaborationType, Commitment, Level,', rel, 'CollaborationType, Commitment');
  s = replaceOnce(s, '  lookingFor: LookingFor[];\n  languages?:', '  lookingFor: LookingFor[];\n  collaborationPreferences?: CollaborationType[];\n  languages?:', rel, '  collaborationPreferences?: CollaborationType[];');
  s = replaceOnce(s,
    '            <p className="mt-0.5 truncate text-sm text-[var(--bc-muted)]">{builder.headline || (builder.role ? labels.roles[builder.role] : "Builder")}</p>\n            <div className="mt-2.5',
    '            <p className="mt-0.5 truncate text-sm text-[var(--bc-muted)]">{builder.headline || (builder.role ? labels.roles[builder.role] : "Builder")}</p>\n            {builder.collaborationPreferences?.length ? <div className="mt-2 flex flex-wrap gap-1">{builder.collaborationPreferences.slice(0, 3).map((type) => <CollaborationTypeBadge key={type} type={type} locale={locale} compact />)}</div> : null}\n            <div className="mt-2.5', rel,
    'builder.collaborationPreferences?.length ? <div'
  );
  return s;
});

// 13) People-to-people matching
edit("src/lib/matching.ts", (s) => {
  const rel = "src/lib/matching.ts";
  s = replaceOnce(s, 'import type { Commitment, Goal,', 'import type { CollaborationType, Commitment, Goal,', rel, 'CollaborationType, Commitment');
  s = replaceOnce(s, '  lookingFor?: LookingFor[];\n  languages?:', '  lookingFor?: LookingFor[];\n  collaborationPreferences?: CollaborationType[];\n  languages?:', rel, '  collaborationPreferences?: CollaborationType[];');
  s = replaceOnce(s,
    '  const sharedLanguages = (me.languages ?? []).filter((language) => (other.languages ?? []).includes(language));',
    '  const sharedCollaborationTypes = (me.collaborationPreferences ?? []).filter((type) => (other.collaborationPreferences ?? []).includes(type));\n  if (sharedCollaborationTypes.length) {\n    score += Math.min(10, sharedCollaborationTypes.length * 5);\n    reasons.push(en ? "You are open to compatible collaboration models" : "Szukacie zgodnych form współpracy");\n  }\n  const sharedLanguages = (me.languages ?? []).filter((language) => (other.languages ?? []).includes(language));', rel,
    'You are open to compatible collaboration models'
  );
  return s;
});

// 14) Public builder profile
edit("src/app/(app)/builders/[id]/page.tsx", (s) => {
  const rel = "src/app/(app)/builders/[id]/page.tsx";
  s = replaceOnce(s, 'import { UserRoleBadge } from "@/components/ui/user-role-badge";\n', 'import { UserRoleBadge } from "@/components/ui/user-role-badge";\nimport { CollaborationTypeBadge } from "@/components/collaboration/collaboration-type-badge";\n', rel, 'CollaborationTypeBadge');
  s = replaceOnce(s,
    '              <div><p className="text-[12px] text-[var(--bc-faint)]">{en ? "Open to" : "Otwartość"}</p><p className="mt-1 font-medium">{profile.lookingFor.length ? profile.lookingFor.map((item) => labels.lookingFor[item]).join(" · ") : "-"}</p></div>\n',
    '              <div><p className="text-[12px] text-[var(--bc-faint)]">{en ? "Open to" : "Otwartość"}</p><p className="mt-1 font-medium">{profile.lookingFor.length ? profile.lookingFor.map((item) => labels.lookingFor[item]).join(" · ") : "-"}</p></div>\n              <div className="sm:col-span-2"><p className="text-[12px] text-[var(--bc-faint)]">{en ? "Collaboration type" : "Forma współpracy"}</p>{profile.collaborationPreferences.length ? <div className="mt-2 flex flex-wrap gap-1.5">{profile.collaborationPreferences.map((type) => <CollaborationTypeBadge key={type} type={type} locale={locale} />)}</div> : <p className="mt-1 font-medium">-</p>}</div>\n', rel,
    'profile.collaborationPreferences.length ? <div'
  );
  return s;
});

// 15) Public username profile
edit("src/app/u/[username]/page.tsx", (s) => {
  const rel = "src/app/u/[username]/page.tsx";
  s = replaceOnce(s, 'import { UserRoleBadge } from "@/components/ui/user-role-badge";\n', 'import { UserRoleBadge } from "@/components/ui/user-role-badge";\nimport { CollaborationTypeBadge } from "@/components/collaboration/collaboration-type-badge";\n', rel, 'CollaborationTypeBadge');
  s = replaceOnce(s,
    '          <p className="text-sm text-[var(--bc-muted)]">{profile.lookingFor.length ? profile.lookingFor.map((item) => labels.lookingFor[item]).join(" · ") : "-"}</p>\n',
    '          <p className="text-sm text-[var(--bc-muted)]">{profile.lookingFor.length ? profile.lookingFor.map((item) => labels.lookingFor[item]).join(" · ") : "-"}</p>\n          {profile.collaborationPreferences.length ? <div className="mt-3 flex flex-wrap gap-1.5">{profile.collaborationPreferences.map((type) => <CollaborationTypeBadge key={type} type={type} locale={locale} />)}</div> : null}\n', rel,
    'profile.collaborationPreferences.length ? <div className="mt-3 flex flex-wrap gap-1.5"'
  );
  return s;
});

if (checkOnly) {
  console.log("\nPreflight zakończony: wszystkie oczekiwane fragmenty aktualnego repo zostały znalezione. Możesz uruchomić skrypt ponownie bez --check.\n");
} else {
  console.log(`\nGotowe. Kopie bezpieczeństwa: ${backupRoot}`);
  console.log("Następnie uruchom migrację database/migrations/20260901_collaboration_types.sql, potem typecheck/lint/build.\n");
}
