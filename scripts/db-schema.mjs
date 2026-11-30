import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const raw = readFileSync(".env.vercel", "utf8");
const match = raw.match(/^DATABASE_URL="?(.+?)"?$/m);
const sql = neon(match[1]);

const cols = await sql`
  select table_name, column_name, data_type, column_default, is_nullable
  from information_schema.columns
  where table_schema = 'public' and table_name in ('orders','order_items','products')
  order by table_name, ordinal_position
`;
const funcs = await sql`
  select routine_name
  from information_schema.routines
  where routine_schema = 'public'
  order by routine_name
`;
const constraints = await sql`
  select conname, pg_get_constraintdef(oid) as def
  from pg_constraint
  where conrelid = 'public.orders'::regclass
`;
console.log(JSON.stringify({ cols, funcs, constraints }, null, 2));
