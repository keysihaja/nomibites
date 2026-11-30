import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const raw = readFileSync(".env.vercel", "utf8");
const m = raw.match(/^DATABASE_URL="?(.+?)"?$/m);
const sql = neon(m[1]);
const enums = await sql`
  select t.typname, e.enumlabel
  from pg_type t join pg_enum e on e.enumtypid = t.oid
  order by t.typname, e.enumsortorder
`;
console.log(JSON.stringify(enums, null, 2));
