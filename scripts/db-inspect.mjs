import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const raw = readFileSync(".env.vercel", "utf8");
const match = raw.match(/^DATABASE_URL="?(.+?)"?$/m);
const sql = neon(match[1]);

const categories = await sql`select * from public.product_categories order by name`;
const products = await sql`select * from public.products order by created_at`;
const settings = await sql`select key, value from public.site_settings order by key`;
const orders = await sql`select id, order_number, customer_name, status, total, created_at from public.orders order by created_at desc limit 10`;
const counts = await sql`select
  (select count(*) from public.orders) as orders,
  (select count(*) from public.profiles) as profiles,
  (select count(*) from public.feedback) as feedback`;

console.log(JSON.stringify({ categories, products, settings, orders, counts }, null, 2));
