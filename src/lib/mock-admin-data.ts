import type {
  Ingredient,
  Product,
  Recipe,
  ProductionOrder,
  InventoryMovement,
  Order,
  FinancialTransaction,
} from "@/types/database";

export const MOCK_INGREDIENTS: Ingredient[] = [
  {
    id: "ing-1",
    name: "Tepung Terigu Segitiga Biru",
    category: "Bahan Kering",
    unit: "gram",
    current_stock: 4500,
    min_stock: 1000,
    purchase_price: 13,
    expiration_date: "2027-06-30",
    is_active: true,
    created_at: "2026-11-01T08:00:00Z",
    updated_at: "2026-11-20T10:00:00Z",
  },
  {
    id: "ing-2",
    name: "Gula Pasir Gulaku",
    category: "Bahan Kering",
    unit: "gram",
    current_stock: 3200,
    min_stock: 800,
    purchase_price: 16,
    expiration_date: "2027-12-31",
    is_active: true,
    created_at: "2026-11-01T08:00:00Z",
    updated_at: "2026-11-20T10:00:00Z",
  },
  {
    id: "ing-3",
    name: "Cokelat Batang Dark Compound",
    category: "Bahan Kering",
    unit: "gram",
    current_stock: 2400,
    min_stock: 600,
    purchase_price: 48,
    expiration_date: "2027-08-15",
    is_active: true,
    created_at: "2026-11-01T08:00:00Z",
    updated_at: "2026-11-20T10:00:00Z",
  },
  {
    id: "ing-4",
    name: "Butter Wijsman Premium",
    category: "Bahan Dingin",
    unit: "gram",
    current_stock: 1600,
    min_stock: 500,
    purchase_price: 78,
    expiration_date: "2027-03-31",
    is_active: true,
    created_at: "2026-11-01T08:00:00Z",
    updated_at: "2026-11-20T10:00:00Z",
  },
  {
    id: "ing-5",
    name: "Telur Ayam Fresh",
    category: "Bahan Dingin",
    unit: "pcs",
    current_stock: 50,
    min_stock: 15,
    purchase_price: 2000,
    expiration_date: "2026-12-15",
    is_active: true,
    created_at: "2026-11-01T08:00:00Z",
    updated_at: "2026-11-20T10:00:00Z",
  },
  {
    id: "ing-6",
    name: "Choco Chip Colatta",
    category: "Bahan Kering",
    unit: "gram",
    current_stock: 1100,
    min_stock: 300,
    purchase_price: 52,
    expiration_date: "2027-09-30",
    is_active: true,
    created_at: "2026-11-01T08:00:00Z",
    updated_at: "2026-11-20T10:00:00Z",
  },
  {
    id: "ing-7",
    name: "Biskuit Oreo Asli",
    category: "Bahan Kering",
    unit: "gram",
    current_stock: 750,
    min_stock: 250,
    purchase_price: 42,
    expiration_date: "2027-05-30",
    is_active: true,
    created_at: "2026-11-01T08:00:00Z",
    updated_at: "2026-11-20T10:00:00Z",
  },
  {
    id: "ing-8",
    name: "Cokelat Bubuk Pure Cocoa",
    category: "Bahan Kering",
    unit: "gram",
    current_stock: 900,
    min_stock: 300,
    purchase_price: 36,
    expiration_date: "2027-10-15",
    is_active: true,
    created_at: "2026-11-01T08:00:00Z",
    updated_at: "2026-11-20T10:00:00Z",
  },
];

export const MOCK_PRODUCTS: Product[] = [
  {
    id: "prod-1",
    category_id: "cat-1",
    name: "Fudge Brownies Choco Chip",
    variant: "Choco Chip",
    slug: "fudge-brownies-choco-chip",
    description: "Fudgy brownies legit dengan lapisan shiny crust renyah dan limpahan choco chip premium.",
    image_url: null,
    selling_price: 45000,
    stock_qty: 24,
    min_stock: 5,
    is_available: true,
    is_active: true,
    created_at: "2026-11-01T08:00:00Z",
    updated_at: "2026-11-20T10:00:00Z",
    product_categories: { name: "Fudgy Brownies" },
  },
  {
    id: "prod-2",
    category_id: "cat-1",
    name: "Fudge Brownies Oreo",
    variant: "Oreo",
    slug: "fudge-brownies-oreo",
    description: "Fudgy brownies padat nyoklat dengan topping kepingan biskuit Oreo gurih nikmat.",
    image_url: null,
    selling_price: 48000,
    stock_qty: 18,
    min_stock: 5,
    is_available: true,
    is_active: true,
    created_at: "2026-11-01T08:00:00Z",
    updated_at: "2026-11-20T10:00:00Z",
    product_categories: { name: "Fudgy Brownies" },
  },
  {
    id: "prod-3",
    category_id: "cat-2",
    name: "Cookies Artisan Choco",
    variant: "Original Choco",
    slug: "cookies-artisan-choco",
    description: "Cookies wangi butter bertekstur chewy di dalam dan garing di luar dengan lelehan cokelat.",
    image_url: null,
    selling_price: 35000,
    stock_qty: 30,
    min_stock: 8,
    is_available: true,
    is_active: true,
    created_at: "2026-11-01T08:00:00Z",
    updated_at: "2026-11-20T10:00:00Z",
    product_categories: { name: "Artisan Cookies" },
  },
];

export const MOCK_RECIPES: (Omit<Recipe, "products" | "recipe_items"> & {
  products?: { name: string; variant: string | null } | any;
  recipe_items: {
    id: string;
    ingredient_id: string;
    quantity: number;
    note: string | null;
    ingredients: {
      name: string;
      unit: string;
      current_stock: number;
      min_stock: number;
      purchase_price: number;
    };
  }[];
})[] = [
  {
    id: "rec-1",
    product_id: "prod-1",
    name: "Resep Standar Fudge Brownies Choco Chip",
    batch_output_qty: 10,
    notes: "Takaran 1 loyang ukuran 20x20 cm dipotong menjadi 10 potong saji.",
    is_active: true,
    created_at: "2026-11-05T08:00:00Z",
    updated_at: "2026-11-20T08:00:00Z",
    products: { name: "Fudge Brownies Choco Chip", variant: "Choco Chip" },
    recipe_items: [
      {
        id: "ri-1",
        ingredient_id: "ing-1",
        quantity: 150,
        note: "Tepung Terigu diayak",
        ingredients: { name: "Tepung Terigu Segitiga Biru", unit: "gram", current_stock: 4500, min_stock: 1000, purchase_price: 13 },
      },
      {
        id: "ri-2",
        ingredient_id: "ing-2",
        quantity: 200,
        note: "Gula pasir halus",
        ingredients: { name: "Gula Pasir Gulaku", unit: "gram", current_stock: 3200, min_stock: 800, purchase_price: 16 },
      },
      {
        id: "ri-3",
        ingredient_id: "ing-3",
        quantity: 150,
        note: "Dilelehkan bersama butter",
        ingredients: { name: "Cokelat Batang Dark Compound", unit: "gram", current_stock: 2400, min_stock: 600, purchase_price: 48 },
      },
      {
        id: "ri-4",
        ingredient_id: "ing-4",
        quantity: 100,
        note: "Butter cair suhu ruang",
        ingredients: { name: "Butter Wijsman Premium", unit: "gram", current_stock: 1600, min_stock: 500, purchase_price: 78 },
      },
      {
        id: "ri-5",
        ingredient_id: "ing-5",
        quantity: 2,
        note: "Telur suhu ruang dikocok lepas",
        ingredients: { name: "Telur Ayam Fresh", unit: "pcs", current_stock: 50, min_stock: 15, purchase_price: 2000 },
      },
      {
        id: "ri-6",
        ingredient_id: "ing-6",
        quantity: 60,
        note: "Topping atas dan dalam adonan",
        ingredients: { name: "Choco Chip Colatta", unit: "gram", current_stock: 1100, min_stock: 300, purchase_price: 52 },
      },
    ],
  },
  {
    id: "rec-2",
    product_id: "prod-2",
    name: "Resep Standar Fudge Brownies Oreo",
    batch_output_qty: 10,
    notes: "Takaran 1 loyang brownies legit dengan topping kepingan Oreo renyah.",
    is_active: true,
    created_at: "2026-11-05T08:00:00Z",
    updated_at: "2026-11-20T08:00:00Z",
    products: { name: "Fudge Brownies Oreo", variant: "Oreo" },
    recipe_items: [
      {
        id: "ri-7",
        ingredient_id: "ing-1",
        quantity: 150,
        note: "Tepung terigu diayak",
        ingredients: { name: "Tepung Terigu Segitiga Biru", unit: "gram", current_stock: 4500, min_stock: 1000, purchase_price: 13 },
      },
      {
        id: "ri-8",
        ingredient_id: "ing-2",
        quantity: 200,
        note: "Gula pasir",
        ingredients: { name: "Gula Pasir Gulaku", unit: "gram", current_stock: 3200, min_stock: 800, purchase_price: 16 },
      },
      {
        id: "ri-9",
        ingredient_id: "ing-3",
        quantity: 150,
        note: "Dilelehkan",
        ingredients: { name: "Cokelat Batang Dark Compound", unit: "gram", current_stock: 2400, min_stock: 600, purchase_price: 48 },
      },
      {
        id: "ri-10",
        ingredient_id: "ing-4",
        quantity: 100,
        note: "Butter wangi",
        ingredients: { name: "Butter Wijsman Premium", unit: "gram", current_stock: 1600, min_stock: 500, purchase_price: 78 },
      },
      {
        id: "ri-11",
        ingredient_id: "ing-5",
        quantity: 2,
        note: "Telur fresh",
        ingredients: { name: "Telur Ayam Fresh", unit: "pcs", current_stock: 50, min_stock: 15, purchase_price: 2000 },
      },
      {
        id: "ri-12",
        ingredient_id: "ing-7",
        quantity: 80,
        note: "Kepingan biskuit Oreo topping",
        ingredients: { name: "Biskuit Oreo Asli", unit: "gram", current_stock: 750, min_stock: 250, purchase_price: 42 },
      },
    ],
  },
  {
    id: "rec-3",
    product_id: "prod-3",
    name: "Resep Cookies Artisan Choco",
    batch_output_qty: 12,
    notes: "1 batch menghasilkan 12 pcs cookies bulat sedang.",
    is_active: true,
    created_at: "2026-11-06T08:00:00Z",
    updated_at: "2026-11-20T08:00:00Z",
    products: { name: "Cookies Artisan Choco", variant: "Original Choco" },
    recipe_items: [
      {
        id: "ri-13",
        ingredient_id: "ing-1",
        quantity: 200,
        note: "Tepung terigu",
        ingredients: { name: "Tepung Terigu Segitiga Biru", unit: "gram", current_stock: 4500, min_stock: 1000, purchase_price: 13 },
      },
      {
        id: "ri-14",
        ingredient_id: "ing-2",
        quantity: 150,
        note: "Gula pasir",
        ingredients: { name: "Gula Pasir Gulaku", unit: "gram", current_stock: 3200, min_stock: 800, purchase_price: 16 },
      },
      {
        id: "ri-15",
        ingredient_id: "ing-4",
        quantity: 120,
        note: "Butter suhu ruang",
        ingredients: { name: "Butter Wijsman Premium", unit: "gram", current_stock: 1600, min_stock: 500, purchase_price: 78 },
      },
      {
        id: "ri-16",
        ingredient_id: "ing-5",
        quantity: 1,
        note: "Telur",
        ingredients: { name: "Telur Ayam Fresh", unit: "pcs", current_stock: 50, min_stock: 15, purchase_price: 2000 },
      },
      {
        id: "ri-17",
        ingredient_id: "ing-6",
        quantity: 80,
        note: "Choco chip taburan",
        ingredients: { name: "Choco Chip Colatta", unit: "gram", current_stock: 1100, min_stock: 300, purchase_price: 52 },
      },
    ],
  },
];

export const MOCK_PRODUCTION_ORDERS: (Omit<
  ProductionOrder,
  "products" | "recipes"
> & {
  products: { name: string; variant: string | null };
  recipes: { name: string; batch_output_qty: number };
})[] = [
  {
    id: "prd-1",
    order_number: "PRD-202611-001",
    product_id: "prod-1",
    recipe_id: "rec-1",
    planned_batches: 2,
    planned_qty: 20,
    actual_qty: 20,
    status: "completed",
    scheduled_date: "2026-11-20",
    started_at: "2026-11-20T08:30:00Z",
    completed_at: "2026-11-20T11:00:00Z",
    notes: "Batch pagi untuk stok kantin dan website",
    materials_consumed: true,
    finished_stock_added: true,
    created_by: null,
    created_at: "2026-11-20T08:00:00Z",
    updated_at: "2026-11-20T11:00:00Z",
    products: { name: "Fudge Brownies Choco Chip", variant: "Choco Chip" },
    recipes: { name: "Resep Standar Fudge Brownies Choco Chip", batch_output_qty: 10 },
  },
  {
    id: "prd-2",
    order_number: "PRD-202611-002",
    product_id: "prod-2",
    recipe_id: "rec-2",
    planned_batches: 1.5,
    planned_qty: 15,
    actual_qty: 15,
    status: "completed",
    scheduled_date: "2026-11-22",
    started_at: "2026-11-22T09:00:00Z",
    completed_at: "2026-11-22T11:30:00Z",
    notes: "Brownies oreo fresh baked",
    materials_consumed: true,
    finished_stock_added: true,
    created_by: null,
    created_at: "2026-11-22T08:30:00Z",
    updated_at: "2026-11-22T11:30:00Z",
    products: { name: "Fudge Brownies Oreo", variant: "Oreo" },
    recipes: { name: "Resep Standar Fudge Brownies Oreo", batch_output_qty: 10 },
  },
  {
    id: "prd-3",
    order_number: "PRD-202611-003",
    product_id: "prod-3",
    recipe_id: "rec-3",
    planned_batches: 2,
    planned_qty: 24,
    actual_qty: null,
    status: "in_progress",
    scheduled_date: "2026-11-24",
    started_at: "2026-11-24T09:15:00Z",
    completed_at: null,
    notes: "Sedang dalam proses pemanggangan di oven",
    materials_consumed: true,
    finished_stock_added: false,
    created_by: null,
    created_at: "2026-11-24T09:00:00Z",
    updated_at: "2026-11-24T09:15:00Z",
    products: { name: "Cookies Artisan Choco", variant: "Original Choco" },
    recipes: { name: "Resep Cookies Artisan Choco", batch_output_qty: 12 },
  },
  {
    id: "prd-4",
    order_number: "PRD-202611-004",
    product_id: "prod-1",
    recipe_id: "rec-1",
    planned_batches: 3,
    planned_qty: 30,
    actual_qty: null,
    status: "planned",
    scheduled_date: "2026-11-26",
    started_at: null,
    completed_at: null,
    notes: "Persiapan stok akhir pekan",
    materials_consumed: false,
    finished_stock_added: false,
    created_by: null,
    created_at: "2026-11-24T10:00:00Z",
    updated_at: "2026-11-24T10:00:00Z",
    products: { name: "Fudge Brownies Choco Chip", variant: "Choco Chip" },
    recipes: { name: "Resep Standar Fudge Brownies Choco Chip", batch_output_qty: 10 },
  },
];

export const MOCK_MOVEMENTS: (Omit<InventoryMovement, "ingredients" | "products"> & {
  ingredients?: { name: string; unit: string } | any;
  products?: { name: string; variant: string | null } | any;
})[] = [
  {
    id: "mov-1",
    movement_type: "in",
    item_type: "finished_goods",
    ingredient_id: null,
    product_id: "prod-1",
    quantity: 20,
    unit_cost: 22000,
    reference_type: "production",
    reference_id: "prd-1",
    notes: "Hasil produksi batch PRD-202611-001 (Fudge Brownies Choco Chip)",
    created_by: null,
    created_at: "2026-11-20T11:00:00Z",
    products: { name: "Fudge Brownies Choco Chip", variant: "Choco Chip" },
  },
  {
    id: "mov-2",
    movement_type: "out",
    item_type: "raw_material",
    ingredient_id: "ing-3",
    product_id: null,
    quantity: 300,
    unit_cost: 48,
    reference_type: "production",
    reference_id: "prd-1",
    notes: "Konsumsi cokelat batang untuk batch PRD-202611-001",
    created_by: null,
    created_at: "2026-11-20T08:30:00Z",
    ingredients: { name: "Cokelat Batang Dark Compound", unit: "gram" },
  },
  {
    id: "mov-3",
    movement_type: "out",
    item_type: "raw_material",
    ingredient_id: "ing-1",
    product_id: null,
    quantity: 300,
    unit_cost: 13,
    reference_type: "production",
    reference_id: "prd-1",
    notes: "Konsumsi tepung terigu untuk batch PRD-202611-001",
    created_by: null,
    created_at: "2026-11-20T08:30:00Z",
    ingredients: { name: "Tepung Terigu Segitiga Biru", unit: "gram" },
  },
  {
    id: "mov-4",
    movement_type: "in",
    item_type: "raw_material",
    ingredient_id: "ing-1",
    product_id: null,
    quantity: 5000,
    unit_cost: 13,
    reference_type: "purchase",
    reference_id: null,
    notes: "Pembelian bahan baku di Toko Sri Rejeki Banyumanik",
    created_by: null,
    created_at: "2026-11-19T14:00:00Z",
    ingredients: { name: "Tepung Terigu Segitiga Biru", unit: "gram" },
  },
  {
    id: "mov-5",
    movement_type: "out",
    item_type: "finished_goods",
    ingredient_id: null,
    product_id: "prod-1",
    quantity: 2,
    unit_cost: 45000,
    reference_type: "order",
    reference_id: "ord-81",
    notes: "Penjualan pesanan online pelanggan #ORD-081",
    created_by: null,
    created_at: "2026-11-21T13:30:00Z",
    products: { name: "Fudge Brownies Choco Chip", variant: "Choco Chip" },
  },
  {
    id: "mov-6",
    movement_type: "adjustment",
    item_type: "finished_goods",
    ingredient_id: null,
    product_id: "prod-2",
    quantity: 18,
    unit_cost: 48000,
    reference_type: "opname",
    reference_id: null,
    notes: "Penyesuaian stok opname fisik display dapur",
    created_by: null,
    created_at: "2026-11-23T17:00:00Z",
    products: { name: "Fudge Brownies Oreo", variant: "Oreo" },
  },
];

export const MOCK_ORDERS: (any)[] = [
  {
    id: "ord-81",
    order_number: "ORD-202611-081",
    customer_id: "cust-1",
    customer_name: "Dinda Pratiwi",
    customer_phone: "081234567801",
    delivery_method: "pickup",
    pickup_time: "2026-11-21 15:00",
    shipping_address: null,
    status: "completed",
    subtotal: 90000,
    discount_amount: 0,
    shipping_cost: 0,
    total_amount: 90000,
    payment_method: "transfer",
    payment_status: "paid",
    paid_at: "2026-11-21T13:30:00Z",
    notes: "Ambil langsung di Tembalang",
    created_at: "2026-11-21T13:00:00Z",
    updated_at: "2026-11-21T15:30:00Z",
    profiles: { full_name: "Dinda Pratiwi", phone: "081234567801" },
    order_items: [
      { id: "oi-1", product_id: "prod-1", quantity: 2, unit_price: 45000 },
    ],
  },
  {
    id: "ord-82",
    order_number: "ORD-202611-082",
    customer_id: "cust-2",
    customer_name: "Reza Aditya",
    customer_phone: "081398765432",
    delivery_method: "pickup",
    pickup_time: "2026-11-23 12:00",
    shipping_address: null,
    status: "confirmed",
    subtotal: 83000,
    discount_amount: 0,
    shipping_cost: 0,
    total_amount: 83000,
    payment_method: "transfer",
    payment_status: "paid",
    paid_at: "2026-11-23T10:15:00Z",
    notes: "Titip di Kantin FEB",
    created_at: "2026-11-23T10:00:00Z",
    updated_at: "2026-11-23T10:20:00Z",
    profiles: { full_name: "Reza Aditya", phone: "081398765432" },
    order_items: [
      { id: "oi-2", product_id: "prod-2", quantity: 1, unit_price: 48000 },
      { id: "oi-3", product_id: "prod-3", quantity: 1, unit_price: 35000 },
    ],
  },
  {
    id: "ord-83",
    order_number: "ORD-202611-083",
    customer_id: "cust-3",
    customer_name: "Nabila Saraswati",
    customer_phone: "085612349876",
    delivery_method: "pickup",
    pickup_time: "2026-11-24 16:00",
    shipping_address: null,
    status: "pending",
    subtotal: 45000,
    discount_amount: 0,
    shipping_cost: 0,
    total_amount: 45000,
    payment_method: "transfer",
    payment_status: "unpaid",
    paid_at: null,
    notes: "Mohon siapkan pita ucapan",
    created_at: "2026-11-24T08:30:00Z",
    updated_at: "2026-11-24T08:30:00Z",
    profiles: { full_name: "Nabila Saraswati", phone: "085612349876" },
    order_items: [
      { id: "oi-4", product_id: "prod-1", quantity: 1, unit_price: 45000 },
    ],
  },
];

export const MOCK_CONSIGNMENT = [
  { product_id: "prod-1", deposited_qty: 15, sold_qty: 10, remaining_qty: 5 },
  { product_id: "prod-2", deposited_qty: 12, sold_qty: 8, remaining_qty: 4 },
  { product_id: "prod-3", deposited_qty: 20, sold_qty: 15, remaining_qty: 5 },
];

export const MOCK_TRANSACTIONS: FinancialTransaction[] = [
  {
    id: "tx-1",
    transaction_date: "2026-11-21",
    transaction_type: "income",
    source: "sales",
    category: "Penjualan Online",
    amount: 90000,
    reference_type: "order",
    reference_id: "ord-81",
    description: "Pendapatan pesanan online #ORD-202611-081",
    created_by: null,
    created_at: "2026-11-21T13:30:00Z",
  },
  {
    id: "tx-2",
    transaction_date: "2026-11-23",
    transaction_type: "income",
    source: "sales",
    category: "Penjualan Online",
    amount: 83000,
    reference_type: "order",
    reference_id: "ord-82",
    description: "Pendapatan pesanan online #ORD-202611-082",
    created_by: null,
    created_at: "2026-11-23T10:15:00Z",
  },
  {
    id: "tx-3",
    transaction_date: "2026-11-19",
    transaction_type: "expense",
    source: "procurement",
    category: "Pembelian Bahan Baku",
    amount: 65000,
    reference_type: "purchase",
    reference_id: null,
    description: "Pembelian bahan baku (tepung & gula) di Toko Sri Rejeki",
    created_by: null,
    created_at: "2026-11-19T14:30:00Z",
  },
];

/**
 * Aligns fallback mock recipes with real database products and ingredients by name
 * so the production calculator and recipe editor remain linked when recipes table is empty.
 */
export function alignMockRecipesWithCatalog(
  recipes: typeof MOCK_RECIPES,
  products: Product[],
  ingredients: Ingredient[]
) {
  return recipes.map((recipe) => {
    const recipeProdName = recipe.products?.name?.toLowerCase().trim() ?? "";
    const matchedProduct =
      products.find((p) => p.id === recipe.product_id) ??
      products.find((p) => p.name.toLowerCase().trim() === recipeProdName) ??
      products.find(
        (p) =>
          recipeProdName &&
          (p.name.toLowerCase().includes(recipeProdName) ||
            recipeProdName.includes(p.name.toLowerCase()))
      );

    const alignedItems = (recipe.recipe_items ?? []).map((item) => {
      const mockName = item.ingredients?.name?.toLowerCase().trim() ?? "";
      const matchedIng =
        ingredients.find((i) => i.id === item.ingredient_id) ??
        ingredients.find((i) => i.name.toLowerCase().trim() === mockName) ??
        ingredients.find(
          (i) =>
            mockName &&
            (mockName.includes(i.name.toLowerCase().trim()) ||
              i.name.toLowerCase().trim().includes(mockName))
        );

      if (!matchedIng) return item;
      return {
        ...item,
        ingredient_id: matchedIng.id,
        ingredients: {
          name: matchedIng.name,
          unit: matchedIng.unit,
          current_stock: Number(matchedIng.current_stock ?? 0),
          min_stock: Number(matchedIng.min_stock ?? 0),
          purchase_price: Number(matchedIng.purchase_price ?? 0),
        },
      };
    });

    return {
      ...recipe,
      product_id: matchedProduct ? matchedProduct.id : recipe.product_id,
      products: matchedProduct
        ? { name: matchedProduct.name, variant: matchedProduct.variant }
        : recipe.products,
      recipe_items: alignedItems,
    };
  });
}
