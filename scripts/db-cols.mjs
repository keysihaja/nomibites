import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const raw = readFileSync(".env.local", "utf8");
const match = raw.match(/^DATABASE_URL="?(.+?)"?$/m);
const sql = neon(match[1]);

for (const table of ["financial_transactions", "inventory_movements", "order_items"]) {
  const cols = await sql`
    select table_name, column_name, data_type, is_nullable, column_default
    from information_schema.columns
    where table_schema = 'public' and table_name = ${table}
    order by ordinal_position
  `;
  console.log(JSON.stringify(cols, null, 2));
}
