import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const raw = readFileSync(".env.vercel", "utf8");
const match = raw.match(/^DATABASE_URL="?(.+?)"?$/m);
if (!match) {
  console.error("DATABASE_URL not found in .env.vercel");
  process.exit(1);
}

const sql = neon(match[1]);
const tables = await sql`
  select table_schema, table_name
  from information_schema.tables
  where table_schema not in ('pg_catalog', 'information_schema')
  order by table_schema, table_name
`;
console.log(JSON.stringify(tables, null, 2));
