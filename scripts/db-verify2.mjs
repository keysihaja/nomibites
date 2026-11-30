import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const raw = readFileSync(".env.local", "utf8");
const match = raw.match(/^DATABASE_URL="?(.+?)"?$/m);
const sql = neon(match[1]);

const enums = await sql`
  select t.typname, e.enumlabel
  from pg_type t join pg_enum e on e.enumtypid = t.oid
  where t.typname in ('order_status','payment_status','fulfillment_type','transaction_type','transaction_source','movement_reference','movement_type','inventory_item_type')
  order by t.typname, e.enumsortorder
`;
const orderCols = await sql`
  select column_name, data_type, is_nullable, column_default
  from information_schema.columns
  where table_schema='public' and table_name='orders'
  order by ordinal_position
`;
const fn = await sql`
  select proname from pg_proc p
  join pg_namespace nsp on nsp.oid = p.pronamespace
  where nsp.nspname='public' and proname='generate_doc_number'
`;
console.log(JSON.stringify({ enums, orderCols, fn }, null, 2));
