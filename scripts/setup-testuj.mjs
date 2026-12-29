import dotenv from "dotenv";
import { readFile } from "node:fs/promises";
import pg from "pg";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });
if (!process.env.DATABASE_URL) throw new Error("Brak DATABASE_URL w .env.local lub w środowisku.");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  for (const name of ["20261229_testuj","20261230_wymiany","20261231_test_covers"]) {
    const sql = await readFile(new URL("../database/migrations/"+name+".sql", import.meta.url), "utf8");
    await client.query(sql);
  }
  console.log("Wymiany: OK");
} finally {
  await client.end();
}
