import dotenv from "dotenv";
import pg from "pg";
import { readFile } from "node:fs/promises";
dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });
if (!process.env.DATABASE_URL) throw Error("Brak DATABASE_URL");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
try {
  await client.connect();
  await client.query(
    await readFile(
      new URL("../database/migrations/20261222_launch_battles.sql", import.meta.url),
      "utf8",
    ),
  );
  console.log("BuildCrew 1.5 OK");
} catch (e) {
  console.error("Migration failed", e.code ?? "");
  process.exitCode = 1;
} finally {
  await client.end();
}
