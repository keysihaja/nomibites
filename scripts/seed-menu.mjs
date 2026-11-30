import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

function connectionString() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const raw = readFileSync(".env.local", "utf8");
  const match = raw.match(/^DATABASE_URL="?(.+?)"?$/m);
  if (!match) throw new Error("DATABASE_URL not found in .env.local");
  return match[1];
}

const sql = neon(connectionString());

const categories = await sql`
  select id, slug from public.product_categories
`;
const brownies = categories.find((c) => c.slug === "brownies")?.id;
const cookies = categories.find((c) => c.slug === "cookies")?.id;
if (!brownies || !cookies) throw new Error("Brownies/Cookies categories missing");

const menu = [
  {
    slug: "fudge-brownies-choco-chip",
    name: "Fudge Brownies Choco Chip",
    variant: "Choco Chip",
    category_id: brownies,
    description:
      "Fudgy brownies dengan shiny crackly crust dan limpahan choco chip di setiap gigitan. Camilan manis favorit mahasiswa sepulang kelas.",
    selling_price: 35000,
    stock_qty: 12,
    min_stock: 3,
    is_available: true,
  },
  {
    slug: "fudge-brownies-oreo",
    name: "Fudge Brownies Oreo",
    variant: "Oreo",
    category_id: brownies,
    description:
      "Dark chocolate fudge yang pekat dan legit dengan topping biskuit Oreo renyah melimpah. Manisnya pas, nggak bikin enek.",
    selling_price: 38000,
    stock_qty: 8,
    min_stock: 3,
    is_available: true,
  },
  {
    slug: "fudge-brownies-classic",
    name: "Fudge Brownies Classic",
    variant: "Classic Fudge",
    category_id: brownies,
    description:
      "Resep klasik Nomibites: cokelat pekat, tekstur padat legit, dan aroma butter yang hangat. Pilihan aman untuk camilan santai.",
    selling_price: 33000,
    stock_qty: 6,
    min_stock: 3,
    is_available: true,
  },
  {
    // Reuse the old, vague "cookies" row.
    slug: "cookies-choco-chip",
    oldSlug: "cookies",
    name: "Cookies Choco Chip",
    variant: "Choco Chip",
    category_id: cookies,
    description:
      "Cookies homemade dengan tepi crispy dan bagian tengah chewy, dipenuhi choco chip premium. Harga satuan masih dalam perhitungan.",
    selling_price: 0,
    stock_qty: 20,
    min_stock: 5,
    is_available: true,
  },
  {
    slug: "cookies-oreo-crunch",
    name: "Cookies Oreo Crunch",
    variant: "Oreo",
    category_id: cookies,
    description:
      "Cookies butter wangi dengan remahan Oreo renyah. Manis, gurih, dan cocok menemani waktu nugas. Harga segera diumumkan.",
    selling_price: 0,
    stock_qty: 15,
    min_stock: 5,
    is_available: true,
  },
];

for (const item of menu) {
  const oldSlug = item.oldSlug ?? item.slug;
  const existing = await sql`
    select id from public.products where slug = ${oldSlug} limit 1
  `;

  if (existing.length > 0) {
    await sql`
      update public.products set
        name = ${item.name},
        slug = ${item.slug},
        variant = ${item.variant},
        category_id = ${item.category_id}::uuid,
        description = ${item.description},
        selling_price = ${item.selling_price},
        stock_qty = ${item.stock_qty},
        min_stock = ${item.min_stock},
        is_available = ${item.is_available},
        is_active = true,
        updated_at = now()
      where id = ${existing[0].id}::uuid
    `;
    console.log(`updated ${item.slug}`);
  } else {
    await sql`
      insert into public.products (
        name, slug, variant, category_id, description, selling_price,
        stock_qty, min_stock, is_available, is_active
      ) values (
        ${item.name}, ${item.slug}, ${item.variant}, ${item.category_id}::uuid,
        ${item.description}, ${item.selling_price}, ${item.stock_qty},
        ${item.min_stock}, ${item.is_available}, true
      )
    `;
    console.log(`inserted ${item.slug}`);
  }
}

const settings = {
  canteen_location: "Tembalang, Semarang (dekat kampus UNDIP)",
  contact_address: "Tembalang, Semarang (dekat kampus UNDIP)",
  contact_whatsapp: "+6281239982218",
  pickup_schedule: "Senin - Jumat: 08.30 - 16.00 WIB",
  store_note: "Camilan manis untuk teman setelah kelas.",
  bank_name: "BCA",
  bank_account_holder: "Nomibites",
};

for (const [key, value] of Object.entries(settings)) {
  await sql`
    insert into public.site_settings (key, value)
    values (${key}, ${value})
    on conflict (key) do update set value = excluded.value
  `;
}

console.log("site settings synced");
console.log("done");
