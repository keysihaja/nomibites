import type { Product, ProductCategory } from "@/types/database";

/**
 * Single source of truth for the Nomibites menu ("menu satuan").
 *
 * These defaults are used when the database has not been configured or is
 * unreachable. Once the database is available, the admin dashboard edits the
 * same records and these values are no longer shown.
 */

export const MENU_CATEGORY_BROWNIES = "cat-brownies";
export const MENU_CATEGORY_COOKIES = "cat-cookies";

export const DEFAULT_CATEGORIES: ProductCategory[] = [
  {
    id: MENU_CATEGORY_BROWNIES,
    name: "Brownies",
    slug: "brownies",
    description: "Fudge brownies legit, dijual per potong (satuan).",
    created_at: new Date("2026-11-01T00:00:00Z").toISOString(),
  },
  {
    id: MENU_CATEGORY_COOKIES,
    name: "Cookies",
    slug: "cookies",
    description: "Cookies homemade chewy, dijual per keping (satuan).",
    created_at: new Date("2026-11-01T00:00:00Z").toISOString(),
  },
];

const now = new Date("2026-11-01T00:00:00Z").toISOString();

export type MenuProduct = Product & { product_categories?: { name: string } | null };

export const DEFAULT_MENU_PRODUCTS: MenuProduct[] = [
  {
    id: "prod-whole-fudgy-brownies",
    category_id: MENU_CATEGORY_BROWNIES,
    name: "Whole Fudgy Brownies",
    variant: "Lotus, Choco Chip, Oreo, Mix",
    slug: "whole-fudgy-brownies",
    description:
      "Brownies fudgy utuh dalam satu box, cocok untuk dibagi atau jadi hadiah. Ukuran 20x10cm.",
    image_url: "/images/products/whole-fudgy-brownies.jpg",
    selling_price: 65000,
    stock_qty: 5,
    min_stock: 1,
    is_available: true,
    is_active: true,
    created_at: now,
    updated_at: now,
    product_categories: { name: "Brownies" },
  },
  {
    id: "prod-fudgy-brownies-pieces",
    category_id: MENU_CATEGORY_BROWNIES,
    name: "Fudgy Brownies in Pieces",
    variant: "Lotus, Choco Chip, Oreo",
    slug: "fudgy-brownies-pieces",
    description:
      "Potongan satuan yang praktis, pas untuk camilan sendiri yang dapat dinikmati kapanpun",
    image_url: "/images/products/fudgy-brownies-pieces.jpg",
    selling_price: 8000,
    stock_qty: 20,
    min_stock: 5,
    is_available: true,
    is_active: true,
    created_at: now,
    updated_at: now,
    product_categories: { name: "Brownies" },
  },
  {
    id: "prod-fudge-choco-chip",
    category_id: MENU_CATEGORY_BROWNIES,
    name: "Fudge Brownies Choco Chip",
    variant: "Choco Chip",
    slug: "fudge-brownies-choco-chip",
    description:
      "Fudgy brownies dengan shiny crackly crust dan limpahan choco chip di setiap gigitan. Camilan manis favorit mahasiswa sepulang kelas.",
    image_url: "/images/products/fudge-brownies-choco-chip.jpg",
    selling_price: 8000,
    stock_qty: 12,
    min_stock: 3,
    is_available: true,
    is_active: true,
    created_at: now,
    updated_at: now,
    product_categories: { name: "Brownies" },
  },
  {
    id: "prod-fudge-oreo",
    category_id: MENU_CATEGORY_BROWNIES,
    name: "Fudge Brownies Oreo",
    variant: "Oreo",
    slug: "fudge-brownies-oreo",
    description:
      "Dark chocolate fudge yang pekat dan legit dengan topping biskuit Oreo renyah melimpah. Manisnya pas, nggak bikin enek.",
    image_url: "/images/products/fudge-brownies-oreo.jpg",
    selling_price: 8000,
    stock_qty: 8,
    min_stock: 3,
    is_available: true,
    is_active: true,
    created_at: now,
    updated_at: now,
    product_categories: { name: "Brownies" },
  },
  {
    id: "prod-fudge-classic",
    category_id: MENU_CATEGORY_BROWNIES,
    name: "Fudge Brownies Classic",
    variant: "Classic Fudge",
    slug: "fudge-brownies-classic",
    description:
      "Resep klasik Nomibites: cokelat pekat, tekstur padat legit, dan aroma butter yang hangat. Pilihan aman untuk camilan santai.",
    image_url: "/images/products/fudge-brownies-classic.jpg",
    selling_price: 8000,
    stock_qty: 6,
    min_stock: 3,
    is_available: true,
    is_active: true,
    created_at: now,
    updated_at: now,
    product_categories: { name: "Brownies" },
  },
  {
    id: "prod-cookies-choco-chip",
    category_id: MENU_CATEGORY_COOKIES,
    name: "Cookies Choco Chip",
    variant: "Choco Chip",
    slug: "cookies-choco-chip",
    description:
      "Cookies homemade dengan tepi crispy dan bagian tengah chewy, dipenuhi choco chip premium. Harga satuan masih dalam perhitungan.",
    image_url: "/images/products/cookies-choco-chip.jpg",
    selling_price: 0,
    stock_qty: 20,
    min_stock: 5,
    is_available: true,
    is_active: true,
    created_at: now,
    updated_at: now,
    product_categories: { name: "Cookies" },
  },
  {
    id: "prod-cookies-oreo",
    category_id: MENU_CATEGORY_COOKIES,
    name: "Cookies Oreo Crunch",
    variant: "Oreo",
    slug: "cookies-oreo-crunch",
    description:
      "Cookies butter wangi dengan remahan Oreo renyah. Manis, gurih, dan cocok menemani waktu nugas. Harga segera diumumkan.",
    image_url: "/images/products/cookies-oreo-crunch.jpg",
    selling_price: 0,
    stock_qty: 15,
    min_stock: 5,
    is_available: true,
    is_active: true,
    created_at: now,
    updated_at: now,
    product_categories: { name: "Cookies" },
  },
];

export const DEFAULT_SITE_SETTINGS: Record<string, string> = {
  canteen_location: "Kantin Utama FEB Universitas Diponegoro (Tembalang, Semarang)",
  contact_whatsapp: "6281239982218",
  contact_instagram: "",
  contact_email: "",
  contact_address: "Tembalang, Semarang (dekat kampus UNDIP)",
  pickup_schedule: "Senin - Jumat: 08.30 - 16.00 WIB",
  bank_name: "BCA",
  bank_account_number: "",
  bank_account_holder: "Nomibites",
  store_note: "A Little Bite of Happiness — Cookies & Brownie",
};

export const DEFAULT_HOME_FEEDBACK = [
  {
    id: "fb-1",
    comment:
      "Brownies choco chip-nya beneran fudgy dan legit! Shiny crust di atasnya renyah, dalemnya nyoklat parah. Pas banget buat camilan setelah kelas.",
    rating: 5,
    customer_name: "Dinda Pratiwi (Mahasiswi Manajemen)",
  },
  {
    id: "fb-2",
    comment:
      "Varian Oreo favorit teman-teman pas nugas. Manisnya pas nggak bikin enek, rasa dark chocolatenya berasa premium.",
    rating: 5,
    customer_name: "Reza Aditya (Mahasiswa)",
  },
  {
    id: "fb-3",
    comment:
      "Cookiesnya wangi butter banget, bagian tengahnya chewy lumer. Packaging rapi dan selalu fresh pas sampai kosan.",
    rating: 5,
    customer_name: "Nabila Saraswati (Tembalang)",
  },
];
