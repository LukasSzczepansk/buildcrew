#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const target = path.resolve(process.argv[2] || process.cwd());
const backupBase = path.join(target, ".buildcrew-hotfix-backups");
if (!fs.existsSync(backupBase)) {
  console.error("Brak katalogu .buildcrew-hotfix-backups");
  process.exit(1);
}
const snapshots = fs.readdirSync(backupBase).sort().reverse();
const chosen = process.argv[3] || snapshots[0];
if (!chosen) {
  console.error("Brak backupów.");
  process.exit(1);
}
const source = path.join(backupBase, chosen);
if (!fs.existsSync(source)) {
  console.error(`Nie istnieje backup: ${chosen}`);
  process.exit(1);
}
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, out); else out.push(full);
  }
  return out;
}
for (const file of walk(source)) {
  const rel = path.relative(source, file);
  const dest = path.join(target, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(file, dest);
  console.log(`przywrócono ${rel}`);
}
console.log(`\nPrzywrócono backup ${chosen}.`);
console.log("Uwaga: nowe pliki aliasów, które wcześniej nie istniały, nie są automatycznie kasowane.");
