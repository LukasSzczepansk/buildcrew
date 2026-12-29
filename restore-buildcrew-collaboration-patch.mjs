#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const repoArgIndex = args.indexOf("--repo");
const repo = path.resolve(repoArgIndex >= 0 ? args[repoArgIndex + 1] : process.cwd());
const backupRoot = path.join(repo, ".buildcrew-collaboration-backup-20260901");

if (!fs.existsSync(backupRoot)) {
  console.error(`Brak backupu: ${backupRoot}`);
  process.exit(1);
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

for (const backupFile of walk(backupRoot)) {
  const rel = path.relative(backupRoot, backupFile);
  const target = path.join(repo, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(backupFile, target);
  console.log(`↩ ${rel}`);
}

for (const rel of [
  "src/lib/collaboration-types.ts",
  "src/components/collaboration/collaboration-type-badge.tsx",
  "database/migrations/20260901_collaboration_types.sql",
]) {
  if (!fs.existsSync(path.join(backupRoot, rel))) {
    fs.rmSync(path.join(repo, rel), { force: true });
    console.log(`− ${rel}`);
  }
}

console.log("\nPliki przywrócone. Ten skrypt nie cofa migracji bazy danych.\n");
