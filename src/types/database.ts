// ---------------------------------------------------------------------------
// Database row types (mirrors supabase/migrations/0001_core_schema.sql)
// ---------------------------------------------------------------------------

export type Profile = {
  id: string;
  full_name: string;
  phone: string | null;
  address: string | null;
  role: "admin" | "customer";
  created_at: string;
  updated_at: string;
};

export type ProductCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
};

export type Product = {
  id: string;
  category_id: string | null;
  name: string;
  variant: string | null;
  slug: string;
  description: string | null;
  image_url: string | null;
  selling_price: number;
  stock_qty: number;
  min_stock: number;
  is_available: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  product_categories?: { name: string } | null;
};

export type Ingredient = {
  id: string;
  name: string;
  category: string | null;
  unit: string;
  current_stock: number;
  min_stock: number;
  purchase_price: number;
  expiration_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Recipe = {
  id: string;
  product_id: string;
  name: string;
  batch_output_qty: number;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  products?: Product | null;
  recipe_items?: RecipeItem[];
};

export type RecipeItem = {
  id: string;
  recipe_id: string;
  ingredient_id: string;
  quantity: number;
  note: string | null;
  ingredients?: Ingredient | null;
};

export type InventoryMovement = {
  id: string;
  movement_type: "in" | "out" | "adjustment" | "transfer";
  item_type: "raw_material" | "finished_goods";
  ingredient_id: string | null;
  product_id: string | null;
  quantity: number;
  unit_cost: number | null;
  reference_type: string;
  reference_id: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
};

export type ProductionOrder = {
  id: string;
  order_number: string;
  product_id: string;
  recipe_id: string | null;
  planned_batches: number;
  planned_qty: number;
  actual_qty: number | null;
  status: "draft" | "planned" | "in_progress" | "completed" | "cancelled";
  scheduled_date: string | null;
  started_at: string | null;
  completed_at: string | null;
  materials_consumed: boolean;
  finished_stock_added: boolean;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  products?: Product | null;
  recipes?: Recipe | null;
};

export type ProductionConsumption = {
  id: string;
  production_order_id: string;
  ingredient_id: string;
  required_qty: number;
  consumed_qty: number;
  created_at: string;
  ingredients?: Ingredient | null;
};

export type Supplier = {
  id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  address: string | null;
  category: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type PurchaseRequest = {
  id: string;
  request_number: string;
  status: "draft" | "requested" | "ordered" | "partially_received" | "received" | "cancelled";
  production_order_id: string | null;
  converted_po_id: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  purchase_request_items?: PurchaseRequestItem[];
};

export type PurchaseRequestItem = {
  id: string;
  request_id: string;
  ingredient_id: string;
  required_qty: number;
  available_stock: number;
  qty_to_purchase: number;
  unit: string;
  ingredients?: Ingredient | null;
};

export type PurchaseOrder = {
  id: string;
  po_number: string;
  supplier_id: string | null;
  purchase_request_id: string | null;
  order_date: string;
  expected_delivery_date: string | null;
  status: "draft" | "requested" | "ordered" | "partially_received" | "received" | "cancelled";
  total_cost: number;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  suppliers?: Supplier | null;
  purchase_order_items?: PurchaseOrderItem[];
};

export type PurchaseOrderItem = {
  id: string;
  po_id: string;
  ingredient_id: string;
  quantity: number;
  unit_price: number;
  received_qty: number;
  line_total: number;
  ingredients?: Ingredient | null;
};

export type GoodsReceipt = {
  id: string;
  receipt_number: string;
  po_id: string;
  receipt_date: string;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  purchase_orders?: PurchaseOrder | null;
  goods_receipt_items?: GoodsReceiptItem[];
};

export type GoodsReceiptItem = {
  id: string;
  receipt_id: string;
  po_item_id: string;
  quantity_received: number;
};

export type Order = {
  id: string;
  order_number: string;
  public_code?: string | null;
  customer_id: string | null;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  fulfillment: "delivery" | "pickup";
  address: string | null;
  order_notes: string | null;
  pickup_date: string | null;
  pickup_time: string | null;
  terms_accepted: boolean;
  status: "pending" | "confirmed" | "processing" | "ready" | "completed" | "cancelled";
  payment_status: "unpaid" | "paid" | "refunded";
  payment_method: string | null;
  subtotal: number;
  discount_amount: number;
  promo_id: string | null;
  total: number;
  total_amount?: number | null;
  stock_deducted: boolean;
  revenue_recorded: boolean;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  profiles?: Profile | null;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
};

export type ConsignmentBatch = {
  id: string;
  batch_number: string;
  location_name: string;
  deposit_date: string;
  status: "prepared" | "deposited" | "partially_sold" | "sold_out" | "settled" | "returned";
  commission_rate: number;
  settled: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  consignment_items?: ConsignmentItem[];
};

export type ConsignmentItem = {
  id: string;
  batch_id: string;
  product_id: string;
  deposit_qty: number;
  sold_qty: number;
  returned_qty: number;
  selling_price: number;
  deposited: boolean;
  created_at: string;
  updated_at: string;
  products?: Product | null;
};

export type ConsignmentSettlement = {
  id: string;
  batch_id: string;
  settlement_date: string;
  gross_sales: number;
  commission_amount: number;
  net_amount: number;
  notes: string | null;
  created_at: string;
  consignment_batches?: ConsignmentBatch | null;
};

export type FinancialTransaction = {
  id: string;
  transaction_type: "income" | "expense";
  source: "sales" | "consignment" | "procurement" | "manual";
  category: string;
  amount: number;
  transaction_date: string;
  reference_type: string | null;
  reference_id: string | null;
  description: string | null;
  created_by: string | null;
  created_at: string;
};

export type ExpenseCategory = {
  id: string;
  name: string;
  is_active: boolean;
};

export type Promotion = {
  id: string;
  name: string;
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_purchase: number;
  bundle_description: string | null;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Feedback = {
  id: string;
  customer_id: string;
  order_id: string | null;
  product_id: string | null;
  rating: number;
  comment: string | null;
  created_at: string;
  profiles?: Profile | null;
  products?: Product | null;
};

export type Complaint = {
  id: string;
  customer_id: string;
  order_id: string | null;
  category: string;
  description: string;
  status: "new" | "in_review" | "responded" | "resolved";
  admin_response: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Profile | null;
  orders?: { order_number: string } | null;
};
