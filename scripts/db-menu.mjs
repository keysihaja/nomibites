import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

function connectionString() {
  const raw = readFileSync(".env.local", "utf8");
  const match = raw.match(/^DATABASE_URL="?(.+?)"?$/m);
  if (!match) throw new Error("DATABASE_URL not found in .env.local");
  return match[1];
}

const sql = neon(connectionString());

const products = await sql`
  select id, slug, name, variant, selling_price, stock_qty, min_stock,
         is_available, is_active, category_id
  from public.products order by created_at
`;
const categories = await sql`
  select id, name, slug from public.product_categories order by name
`;
const settings = await sql`
  select key, value from public.site_settings order by key
`;

console.log(JSON.stringify({ products, categories, settings }, null, 2));
