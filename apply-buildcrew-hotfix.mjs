#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const target = path.resolve(process.argv[2] || process.cwd());
const srcRoot = path.join(target, "src");
const appRoot = path.join(srcRoot, "app");

function die(message) {
  console.error(`\n[BuildCrew hotfix] ${message}\n`);
  process.exit(1);
}

if (!fs.existsSync(path.join(target, "package.json"))) {
  die(`Nie znaleziono package.json w: ${target}`);
}
if (!fs.existsSync(srcRoot)) {
  die(`Nie znaleziono katalogu src w: ${target}`);
}

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const backupRoot = path.join(target, ".buildcrew-hotfix-backups", stamp);
const changed = [];
const skipped = [];
const warnings = [];

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function backupFile(file) {
  if (!fs.existsSync(file)) return;
  const rel = path.relative(target, file);
  const dest = path.join(backupRoot, rel);
  ensureDir(path.dirname(dest));
  fs.copyFileSync(file, dest);
}

function writeChanged(file, content, reason) {
  const previous = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
  if (previous === content) {
    skipped.push(`${path.relative(target, file)} — bez zmian`);
    return false;
  }
  if (previous !== null) backupFile(file);
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, content, "utf8");
  changed.push(`${path.relative(target, file)} — ${reason}`);
  return true;
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".next", ".git", ".buildcrew-hotfix-backups"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function patchFilterBar() {
  const file = path.join(srcRoot, "components", "filters", "filter-bar.tsx");
  if (!fs.existsSync(file)) {
    warnings.push("Nie znaleziono src/components/filters/filter-bar.tsx — pominięto deduplikację filtrów.");
    return;
  }

  let s = fs.readFileSync(file, "utf8");
  const original = s;

  if (!s.includes("function dedupeFilterOptions")) {
    const helper = `
function dedupeFilterOptions<T extends { value: string }>(options: readonly T[]): T[] {
  return Array.from(
    new Map(options.map((option) => [option.value, option] as const)).values(),
  );
}

`;
    const firstExport = s.search(/\bexport\s+(?:default\s+)?(?:function|const|type|interface|class)\b/);
    if (firstExport >= 0) s = s.slice(0, firstExport) + helper + s.slice(firstExport);
    else {
      const importBlock = [...s.matchAll(/^import .*?;\s*$/gm)];
      if (importBlock.length) {
        const last = importBlock[importBlock.length - 1];
        const pos = last.index + last[0].length;
        s = s.slice(0, pos) + "\n" + helper + s.slice(pos);
      } else {
        s = helper + s;
      }
    }
  }

  s = s.replace(/\bfilter\.options\.map\s*\(/g, "dedupeFilterOptions(filter.options).map(");

  if (s !== original) {
    writeChanged(file, s, "usuwa zduplikowane value/key w SelectItem");
  } else {
    skipped.push("filter-bar.tsx — deduplikacja już obecna albo kod ma inny kształt");
  }
}

function patchKnownBrokenProjectLinks() {
  const replacements = new Map([
    ["/premiery/new", "/launches/new"],
    ["/premiery/dodaj", "/launches/new"],
    ["/launches/create", "/launches/new"],
    ["/launches/add", "/launches/new"],
    ["/projekty/new", "/projects/new"],
    ["/projekty/dodaj", "/projects/new"],
    ["/projects/create", "/projects/new"],
    ["/projects/add", "/projects/new"],
    ["/new-project", "/projects/new"],
    ["/add-project", "/projects/new"],
  ]);

  const files = walk(srcRoot).filter((f) => /\.(tsx?|jsx?)$/.test(f));
  let touched = 0;

  for (const file of files) {
    let s = fs.readFileSync(file, "utf8");
    let next = s;
    for (const [from, to] of replacements) {
      next = next.split(`"${from}"`).join(`"${to}"`);
      next = next.split(`'${from}'`).join(`'${to}'`);
      next = next.split("`" + from + "`").join("`" + to + "`");
    }
    if (next !== s) {
      writeChanged(file, next, "naprawia link do istniejącej ścieżki dodawania projektu/premiery");
      touched++;
    }
  }
  if (!touched) skipped.push("Nie znaleziono znanych błędnych literalnych linków Dodaj projekt — dodano aliasy kompatybilności.");
}

function routeKeyForPage(file) {
  const rel = path.relative(appRoot, path.dirname(file)).split(path.sep);
  const filtered = rel.filter((seg) => !(seg.startsWith("(") && seg.endsWith(")")) && !seg.startsWith("@"));
  return "/" + filtered.join("/");
}

function existingPageRoutes() {
  const routes = new Set();
  for (const file of walk(appRoot)) {
    if (/page\.(tsx?|jsx?)$/.test(path.basename(file))) routes.add(routeKeyForPage(file).replace(/\/+$/, "") || "/");
  }
  return routes;
}

function addRedirectAliases() {
  let routes = existingPageRoutes();
  const aliases = [
    ["/premiery/new", "/launches/new"],
    ["/premiery/dodaj", "/launches/new"],
    ["/launches/create", "/launches/new"],
    ["/launches/add", "/launches/new"],
    ["/projekty/new", "/projects/new"],
    ["/projekty/dodaj", "/projects/new"],
    ["/projects/create", "/projects/new"],
    ["/projects/add", "/projects/new"],
    ["/dodaj-projekt", "/projects/new"],
    ["/dodaj-premiere", "/launches/new"],
  ];

  const groupRoot = fs.existsSync(path.join(appRoot, "(app)")) ? path.join(appRoot, "(app)") : appRoot;

  for (const [from, to] of aliases) {
    if (routes.has(from)) {
      skipped.push(`Alias ${from} — route już istnieje`);
      continue;
    }
    const segs = from.split("/").filter(Boolean);
    const file = path.join(groupRoot, ...segs, "page.tsx");
    const content = `import { redirect } from "next/navigation";

export default function LegacyRouteRedirect() {
  redirect(${JSON.stringify(to)});
}
`;
    writeChanged(file, content, `alias kompatybilności ${from} → ${to}`);
    routes.add(from);
  }
}

function patchBuilderLegacyRoute() {
  const possible = [
    path.join(appRoot, "(app)", "builders", "[id]", "page.tsx"),
    path.join(appRoot, "builders", "[id]", "page.tsx"),
  ];
  const file = possible.find(fs.existsSync);
  if (!file) {
    warnings.push("Nie znaleziono /builders/[id]/page.tsx — nie zmieniono legacy profilu.");
    return;
  }

  const marker = "BUILDCRW_LEGACY_BUILDER_REDIRECT";
  const current = fs.readFileSync(file, "utf8");
  if (current.includes(marker)) {
    skipped.push(`${path.relative(target, file)} — legacy redirect już obecny`);
    return;
  }

  const content = `// ${marker}
// /u/[username] jest kanonicznym publicznym profilem. Ten route zachowuje
// kompatybilność ze starymi linkami /builders/<userId>.
import { notFound, redirect } from "next/navigation";
import { getProfileByUserId } from "@/server/data/profiles";

type PageProps = {
  params: Promise<{ id: string }>;
};

type ProfileCandidate = { username?: string | null };

export default async function LegacyBuilderPage({ params }: PageProps) {
  const { id } = await params;

  try {
    const result = await getProfileByUserId(id);
    const candidate: ProfileCandidate | undefined = Array.isArray(result)
      ? (result[0] as ProfileCandidate | undefined)
      : (result as ProfileCandidate | null) ?? undefined;

    if (candidate?.username) {
      redirect(\`/u/\${encodeURIComponent(candidate.username)}\`);
    }
  } catch (error) {
    // redirect() rzuca specjalny wyjątek Next.js — musi przejść dalej.
    if (
      error &&
      typeof error === "object" &&
      "digest" in error &&
      String((error as { digest?: unknown }).digest ?? "").startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }
  }

  // Starsze instalacje mogły zapisywać username zamiast UUID.
  if (/^[A-Za-z0-9._-]{2,64}$/.test(id) && !id.includes("-")) {
    redirect(\`/u/\${encodeURIComponent(id)}\`);
  }

  notFound();
}
`;
  writeChanged(file, content, "naprawia 404 starych linków /builders/<userId> przez redirect do /u/<username>");
}

function patchAvatar404Fallback() {
  const file = path.join(appRoot, "api", "avatar", "[username]", "route.ts");
  if (!fs.existsSync(file)) {
    warnings.push("Nie znaleziono src/app/api/avatar/[username]/route.ts — pominięto avatar fallback.");
    return;
  }

  let s = fs.readFileSync(file, "utf8");
  if (s.includes("BUILDCRW_AVATAR_FALLBACK")) {
    skipped.push("avatar/[username]/route.ts — fallback już obecny");
    return;
  }

  if (!/\busername\b/.test(s)) {
    warnings.push("Route avatara nie używa identyfikatora `username`; nie wykonano ryzykownej automatycznej zmiany.");
    return;
  }

  const helper = `
// BUILDCRW_AVATAR_FALLBACK
function avatarFallbackResponse(username: string) {
  const safe = String(username || "?")
    .replace(/[^\\p{L}\\p{N}._-]/gu, "")
    .slice(0, 2)
    .toUpperCase() || "?";
  const svg = \`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
    <rect width="96" height="96" rx="18" fill="#f1f3ed"/>
    <text x="48" y="52" text-anchor="middle" dominant-baseline="middle"
      font-family="system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif"
      font-size="30" font-weight="700" fill="#263028">\${safe}</text>
  </svg>\`;
  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      "X-BuildCrew-Avatar-Fallback": "1",
    },
  });
}

`;

  const importMatches = [...s.matchAll(/^import[\s\S]*?;\s*$/gm)];
  if (importMatches.length) {
    const last = importMatches[importMatches.length - 1];
    const pos = last.index + last[0].length;
    s = s.slice(0, pos) + "\n" + helper + s.slice(pos);
  } else {
    s = helper + s;
  }

  let replaced = 0;
  const patterns = [
    /return\s+new\s+Response\(\s*null\s*,\s*\{\s*status\s*:\s*404\s*\}\s*\);/g,
    /return\s+new\s+NextResponse\(\s*null\s*,\s*\{\s*status\s*:\s*404\s*\}\s*\);/g,
    /return\s+new\s+Response\(\s*["'`]Not found["'`]\s*,\s*\{\s*status\s*:\s*404\s*\}\s*\);/gi,
    /return\s+new\s+NextResponse\(\s*["'`]Not found["'`]\s*,\s*\{\s*status\s*:\s*404\s*\}\s*\);/gi,
    /return\s+Response\.json\([^;]{0,350}?\{\s*status\s*:\s*404\s*\}\s*\);/g,
    /return\s+NextResponse\.json\([^;]{0,350}?\{\s*status\s*:\s*404\s*\}\s*\);/g,
  ];
  for (const re of patterns) {
    s = s.replace(re, () => {
      replaced++;
      return "return avatarFallbackResponse(username);";
    });
  }

  // Publiczny zaakceptowany avatar nie powinien być no-store; to również ogranicza lawinę requestów.
  s = s.replaceAll('"private, no-store, max-age=0"', '"public, max-age=3600, stale-while-revalidate=86400"');
  s = s.replaceAll("'private, no-store, max-age=0'", "'public, max-age=3600, stale-while-revalidate=86400'");

  if (replaced === 0) {
    // Nie zapisujemy samego helpera, jeśli nie znaleźliśmy bezpiecznego miejsca podmiany 404.
    warnings.push("Avatar route ma niestandardowy kod 404. Zostawiono go bez zmian zamiast ryzykować uszkodzenie uploadów.");
    return;
  }

  writeChanged(file, s, `fallback SVG zamiast ${replaced} odpowiedzi 404 + cache publicznych avatarów`);
}

function installChecker() {
  const file = path.join(target, "scripts", "check-runtime-hotfix.mjs");
  const content = `#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const checks = [];
const add = (ok, label) => checks.push({ ok, label });

const filter = path.join(root, "src/components/filters/filter-bar.tsx");
add(fs.existsSync(filter), "filter-bar istnieje");
if (fs.existsSync(filter)) {
  const s = fs.readFileSync(filter, "utf8");
  add(s.includes("dedupeFilterOptions(filter.options)"), "filtry deduplikują option.value");
}

const validRoutes = [
  "src/app/(app)/launches/new/page.tsx",
  "src/app/launches/new/page.tsx",
].some((p) => fs.existsSync(path.join(root, p)));
add(validRoutes, "route /launches/new istnieje");

const projectRoutes = [
  "src/app/(app)/projects/new/page.tsx",
  "src/app/projects/new/page.tsx",
].some((p) => fs.existsSync(path.join(root, p)));
add(projectRoutes, "route /projects/new istnieje");

const legacyBuilder = [
  "src/app/(app)/builders/[id]/page.tsx",
  "src/app/builders/[id]/page.tsx",
].map((p) => path.join(root, p)).find(fs.existsSync);
add(Boolean(legacyBuilder), "route /builders/[id] istnieje");
if (legacyBuilder) {
  add(fs.readFileSync(legacyBuilder, "utf8").includes("BUILDCRW_LEGACY_BUILDER_REDIRECT"), "stare linki builderów są kompatybilne");
}

const avatar = path.join(root, "src/app/api/avatar/[username]/route.ts");
add(fs.existsSync(avatar), "route avatara istnieje");
if (fs.existsSync(avatar)) {
  const s = fs.readFileSync(avatar, "utf8");
  add(s.includes("BUILDCRW_AVATAR_FALLBACK") || !s.includes("status: 404"), "brak typowego 404 dla braku avatara");
}

let failed = 0;
for (const item of checks) {
  console.log(\`\${item.ok ? "✓" : "✗"} \${item.label}\`);
  if (!item.ok) failed++;
}
if (failed) {
  console.error(\`\\nNieudane kontrole: \${failed}. Jeśli aplikacja ma inną strukturę routingu, podeślij wynik tego skryptu.\`);
  process.exitCode = 1;
} else {
  console.log("\\nBuildCrew runtime hotfix: kontrole statyczne OK.");
}
`;
  writeChanged(file, content, "instaluje szybki checker hotfixa");
}

function printSslHint() {
  for (const envName of [".env.local", ".env"]) {
    const file = path.join(target, envName);
    if (!fs.existsSync(file)) continue;
    const s = fs.readFileSync(file, "utf8");
    const match = s.match(/^DATABASE_URL=(.+)$/m);
    if (!match) continue;
    const url = match[1].trim().replace(/^["']|["']$/g, "");
    const local = /(?:localhost|127\.0\.0\.1|::1)/i.test(url);
    if (!local && /sslmode=require/i.test(url) && !/uselibpqcompat=true/i.test(url)) {
      warnings.push(
        `${envName}: zdalny DATABASE_URL używa sslmode=require. To tylko warning pg 8.x; sprawdź u providera, czy możesz użyć sslmode=verify-full. Patch celowo nie zmienia sekretów.`,
      );
    }
  }
}

console.log(`\nBuildCrew runtime bugfix → ${target}`);
console.log(`Backup → ${backupRoot}\n`);

patchFilterBar();
patchKnownBrokenProjectLinks();
addRedirectAliases();
patchBuilderLegacyRoute();
patchAvatar404Fallback();
installChecker();
printSslHint();

console.log("\nZmienione:");
if (changed.length) changed.forEach((x) => console.log(`  ✓ ${x}`));
else console.log("  (brak)");

if (skipped.length) {
  console.log("\nPominięte / już poprawne:");
  skipped.forEach((x) => console.log(`  · ${x}`));
}

if (warnings.length) {
  console.log("\nUwagi:");
  warnings.forEach((x) => console.log(`  ! ${x}`));
}

console.log(`
Gotowe.

Teraz uruchom:
  npm run typecheck
  node scripts/check-runtime-hotfix.mjs
  npm run build
  npm run dev

Ten patch NIE zmienia schematu bazy. Nie uruchamiaj db:push tylko z powodu tego hotfixa.
Backup poprzednich plików: ${backupRoot}
`);
