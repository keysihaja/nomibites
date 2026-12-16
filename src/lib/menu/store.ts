import "server-only";

import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { revalidatePath } from "next/cache";
import type { Product, ProductCategory } from "@/types/database";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_HOME_FEEDBACK,
  DEFAULT_MENU_PRODUCTS,
  DEFAULT_SITE_SETTINGS,
  type MenuProduct,
} from "@/lib/menu/defaults";
import { resolveProductImage } from "@/lib/menu/images";

export type DataSource = "database" | "fallback";

export interface StorefrontData {
  products: MenuProduct[];
  categories: ProductCategory[];
  settings: Record<string, string>;
  feedback: { id: string; comment: string; rating: number; customer_name: string }[];
  source: DataSource;
}

export interface AdminMenuData {
  products: MenuProduct[];
  categories: ProductCategory[];
  source: DataSource;
}

export interface MenuItemInput {
  id?: string;
  name: string;
  category_id: string | null;
  variant: string;
  description: string;
  selling_price: number;
  stock_qty: number;
  min_stock: number;
  is_available: boolean;
  image_url: string | null;
}

type Sql = any;

let cachedClient: { url: string; sql: any } | null = null;

function connectionString(): string | null {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    null
  );
}

export function isMenuDatabaseConfigured(): boolean {
  return Boolean(connectionString());
}

export function getMenuDb(): Sql | null {
  const url = connectionString();
  if (!url) return null;
  if (cachedClient?.url === url) return cachedClient.sql;
  const sql = neon(url);
  cachedClient = { url, sql };
  return sql;
}

function toNumber(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === "") return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toIso(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function mapProduct(row: Record<string, unknown>): MenuProduct {
  const slug = String(row.slug);
  const rawImage = row.image_url ? String(row.image_url) : null;
  return {
    id: String(row.id),
    category_id: row.category_id ? String(row.category_id) : null,
    name: String(row.name),
    variant: row.variant ? String(row.variant) : null,
    slug,
    description: row.description ? String(row.description) : null,
    image_url: resolveProductImage({ slug, image_url: rawImage }),
    selling_price: toNumber(row.selling_price),
    stock_qty: toNumber(row.stock_qty),
    min_stock: toNumber(row.min_stock),
    is_available: Boolean(row.is_available),
    is_active: Boolean(row.is_active),
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
    product_categories: row.category_name
      ? { name: String(row.category_name) }
      : null,
  };
}

function mapCategory(row: Record<string, unknown>): ProductCategory {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: row.description ? String(row.description) : null,
    created_at: toIso(row.created_at),
  };
}

function fallbackStorefront(): StorefrontData {
  return {
    products: DEFAULT_MENU_PRODUCTS,
    categories: DEFAULT_CATEGORIES,
    settings: { ...DEFAULT_SITE_SETTINGS },
    feedback: DEFAULT_HOME_FEEDBACK,
    source: "fallback",
  };
}

function withWholeBrownies(products: MenuProduct[]): MenuProduct[] {
  const partnerSlugs = ["whole-fudgy-brownies", "fudgy-brownies-pieces"];
  const missing = partnerSlugs
    .map((slug) => DEFAULT_MENU_PRODUCTS.find((p) => p.slug === slug))
    .filter(
      (p): p is MenuProduct =>
        Boolean(p) && !products.some((existing) => existing.slug === p!.slug)
    );
  return products.length > 0 && missing.length > 0
    ? [...missing, ...products]
    : products;
}

export async function getStorefrontData(): Promise<StorefrontData> {
  const sql = getMenuDb();
  if (!sql) return fallbackStorefront();

  try {
    const [productRows, categoryRows, settingsRows, feedbackRows] =
      await Promise.all([
        sql`
          select p.*, c.name as category_name
          from public.products p
          left join public.product_categories c on c.id = p.category_id
          where p.is_active = true
          order by p.created_at asc, p.name asc
        `,
        sql`select * from public.product_categories order by name asc`,
        sql`select key, value from public.site_settings order by key asc`,
        sql`
          select f.id, f.comment, f.rating, pr.full_name
          from public.feedback f
          left join public.profiles pr on pr.id = f.customer_id
          order by f.rating desc, f.created_at desc
          limit 3
        `,
      ]);

    const products = (productRows as Record<string, unknown>[]).map(mapProduct);
    // Tampilkan hanya kategori yang benar-benar dipakai produk aktif, supaya
    // filter katalog tidak menampilkan kategori kosong.
    const categories = (categoryRows as Record<string, unknown>[])
      .map(mapCategory)
      .filter((category) =>
        products.some(
          (product) =>
            product.category_id === category.id ||
            product.product_categories?.name?.toLowerCase() ===
              category.name.toLowerCase()
        )
      );

    const settings: Record<string, string> = { ...DEFAULT_SITE_SETTINGS };
    for (const row of settingsRows as { key: string; value: string | null }[]) {
      if (row.value) settings[row.key] = row.value;
    }

    const feedback =
      (feedbackRows as Record<string, unknown>[]).length > 0
        ? (feedbackRows as Record<string, unknown>[]).map((f) => ({
            id: String(f.id),
            comment: String(f.comment ?? ""),
            rating: toNumber(f.rating, 5),
            customer_name: f.full_name
              ? String(f.full_name)
              : "Pelanggan Nomibites",
          }))
        : DEFAULT_HOME_FEEDBACK;

    return {
      products: products.length > 0 ? products : DEFAULT_MENU_PRODUCTS,
      categories: categories.length > 0 ? categories : DEFAULT_CATEGORIES,
      settings,
      feedback,
      source: "database",
    };
  } catch (err) {
    console.error("getStorefrontData error:", err);
    return fallbackStorefront();
  }
}

export async function getStoreSettings(): Promise<Record<string, string>> {
  const sql = getMenuDb();
  if (!sql) return { ...DEFAULT_SITE_SETTINGS };
  try {
    const rows = (await sql`
      select key, value from public.site_settings order by key asc
    `) as { key: string; value: string | null }[];
    const settings: Record<string, string> = { ...DEFAULT_SITE_SETTINGS };
    for (const row of rows) {
      if (row.value) settings[row.key] = row.value;
    }
    return settings;
  } catch (err) {
    console.error("getStoreSettings error:", err);
    return { ...DEFAULT_SITE_SETTINGS };
  }
}

export async function getAdminMenuData(): Promise<AdminMenuData> {
  const sql = getMenuDb();
  if (!sql) {
    return {
      products: DEFAULT_MENU_PRODUCTS,
      categories: DEFAULT_CATEGORIES,
      source: "fallback",
    };
  }

  try {
    const [productRows, categoryRows] = await Promise.all([
      sql`
        select p.*, c.name as category_name
        from public.products p
        left join public.product_categories c on c.id = p.category_id
        where p.is_active = true
        order by c.name asc, p.name asc
      `,
      sql`select * from public.product_categories order by name asc`,
    ]);

    const products = withWholeBrownies(
      (productRows as Record<string, unknown>[]).map(mapProduct)
    );
    const categories = (categoryRows as Record<string, unknown>[]).map(
      mapCategory
    );

    return {
      products: products.length > 0 ? products : DEFAULT_MENU_PRODUCTS,
      categories: categories.length > 0 ? categories : DEFAULT_CATEGORIES,
      source: "database",
    };
  } catch (err) {
    console.error("getAdminMenuData error:", err);
    return {
      products: DEFAULT_MENU_PRODUCTS,
      categories: DEFAULT_CATEGORIES,
      source: "fallback",
    };
  }
}

export async function getProductDetail(
  id: string
): Promise<{ product: MenuProduct; source: DataSource } | null> {
  const sql = getMenuDb();
  if (sql) {
    try {
      const rows = (await sql`
        select p.*, c.name as category_name
        from public.products p
        left join public.product_categories c on c.id = p.category_id
        where p.id::text = ${id} or p.slug = ${id}
        limit 1
      `) as Record<string, unknown>[];

      if (rows.length > 0) {
        return { product: mapProduct(rows[0]), source: "database" };
      }
    } catch (err) {
      console.error("getProductDetail error:", err);
    }
  }

  const fallback = DEFAULT_MENU_PRODUCTS.find(
    (p) => p.id === id || p.slug === id
  );
  return fallback ? { product: fallback, source: "fallback" } : null;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Build a readable slug from the menu name and variant, avoiding duplicated
 * words (e.g. "Fudge Brownies Choco Chip" + "Choco Chip" stays unchanged).
 */
function menuSlug(name: string, variant: string): string {
  const words = `${name} ${variant}`.split(/\s+/).filter(Boolean);
  const seen = new Set<string>();
  const unique = words.filter((word) => {
    const key = word.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return slugify(unique.join(" "));
}

function uuidOrNull(value: string | null): string | null {
  if (!value) return null;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value
  )
    ? value
    : null;
}

export async function saveMenuItem(
  input: MenuItemInput
): Promise<{ error?: string; success?: string }> {
  if (!input.name.trim()) return { error: "Nama menu wajib diisi." };
  if (input.selling_price < 0) return { error: "Harga tidak boleh negatif." };
  if (input.stock_qty < 0) return { error: "Stok tidak boleh negatif." };

  const sql = getMenuDb();
  if (!sql) {
    return {
      error:
        "Database menu belum terhubung. Hubungkan DATABASE_URL terlebih dahulu.",
    };
  }

  const categoryId = uuidOrNull(input.category_id);
  const slug = menuSlug(input.name, input.variant);

  try {
    if (input.id) {
      await sql`
        update public.products set
          name = ${input.name.trim()},
          category_id = ${categoryId},
          variant = ${input.variant.trim() || null},
          description = ${input.description.trim() || null},
          selling_price = ${input.selling_price},
          stock_qty = ${input.stock_qty},
          min_stock = ${input.min_stock},
          is_available = ${input.is_available},
          image_url = ${input.image_url},
          updated_at = now()
        where id = ${input.id}::uuid
      `;
      revalidatePaths();
      return { success: "Menu berhasil diperbarui." };
    }

    await sql`
      insert into public.products (
        name, category_id, variant, description, selling_price, stock_qty,
        min_stock, is_available, is_active, image_url, slug
      ) values (
        ${input.name.trim()}, ${categoryId}, ${input.variant.trim() || null},
        ${input.description.trim() || null}, ${input.selling_price},
        ${input.stock_qty}, ${input.min_stock}, ${input.is_available}, true,
        ${input.image_url}, ${slug}
      )
    `;
    revalidatePaths();
    return { success: "Menu baru berhasil ditambahkan." };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menyimpan menu.";
    if (message.includes("duplicate key")) {
      return {
        error: "Menu dengan nama/varian ini sudah ada. Ubah nama atau variannya.",
      };
    }
    return { error: message };
  }
}

export async function setMenuItemActive(
  id: string,
  active: boolean
): Promise<{ error?: string; success?: string }> {
  const sql = getMenuDb();
  if (!sql) return { error: "Database menu belum terhubung." };

  try {
    await sql`
      update public.products
      set is_active = ${active}, is_available = ${active ? true : false}, updated_at = now()
      where id = ${id}::uuid
    `;
    revalidatePaths();
    return {
      success: active ? "Menu diaktifkan kembali." : "Menu dinonaktifkan.",
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Gagal mengubah menu." };
  }
}

export async function saveMenuCategory(
  name: string
): Promise<{ error?: string; success?: string }> {
  if (!name.trim()) return { error: "Nama kategori wajib diisi." };
  const sql = getMenuDb();
  if (!sql) return { error: "Database menu belum terhubung." };

  try {
    await sql`
      insert into public.product_categories (name, slug)
      values (${name.trim()}, ${slugify(name)})
    `;
    revalidatePaths();
    return { success: "Kategori berhasil ditambahkan." };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menambah kategori.";
    if (message.includes("duplicate key")) {
      return { error: "Kategori dengan nama ini sudah ada." };
    }
    return { error: message };
  }
}

function revalidatePaths() {
  revalidatePath("/");
  revalidatePath("/catalog");
  revalidatePath("/admin/products");
}
