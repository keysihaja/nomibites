-- =============================================================================
-- Nomibites — Migration 0001: Core Schema
-- Bites Numi bakery management system (ERP + SCM + CRM)
-- PostgreSQL / Supabase
-- =============================================================================

-- Extensions -----------------------------------------------------------------
create extension if not exists "pgcrypto";

-- Enums ----------------------------------------------------------------------
create type public.user_role as enum ('admin', 'customer');

create type public.movement_type as enum ('in', 'out', 'adjustment', 'transfer');

create type public.inventory_item_type as enum ('raw_material', 'finished_goods');

create type public.movement_reference as enum (
  'production', 'production_reversal', 'purchase', 'order', 'order_release',
  'consignment_deposit', 'consignment_return', 'manual', 'opname', 'initial'
);

create type public.production_status as enum (
  'draft', 'planned', 'in_progress', 'completed', 'cancelled'
);

create type public.po_status as enum (
  'draft', 'requested', 'ordered', 'partially_received', 'received', 'cancelled'
);

create type public.order_status as enum (
  'pending', 'confirmed', 'processing', 'ready', 'completed', 'cancelled'
);

create type public.payment_status as enum ('unpaid', 'paid', 'refunded');

create type public.fulfillment_type as enum ('delivery', 'pickup');

create type public.consignment_status as enum (
  'prepared', 'deposited', 'partially_sold', 'sold_out', 'settled', 'returned'
);

create type public.complaint_status as enum ('new', 'in_review', 'responded', 'resolved');

create type public.transaction_type as enum ('income', 'expense');

create type public.transaction_source as enum ('sales', 'consignment', 'procurement', 'manual');

create type public.discount_type as enum ('percentage', 'fixed');

-- -----------------------------------------------------------------------------
-- AUTH & USERS
-- -----------------------------------------------------------------------------

-- profiles: one row per auth.users. role decides access level.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  address text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_profiles_role on public.profiles(role);

-- automatically create a profile whenever a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    'customer'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- PRODUCTS
-- -----------------------------------------------------------------------------

create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.product_categories(id) on delete set null,
  name text not null,
  variant text,
  slug text not null unique,
  description text,
  image_url text,
  selling_price numeric(14,2) not null default 0
    constraint products_price_nonnegative check (selling_price >= 0),
  stock_qty numeric(14,2) not null default 0
    constraint products_stock_nonnegative check (stock_qty >= 0),
  min_stock numeric(14,2) not null default 0,
  is_available boolean not null default false,
  is_active boolean not null default true, -- soft delete; history is preserved
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_products_category on public.products(category_id);
create index idx_products_active on public.products(is_active, is_available);

-- -----------------------------------------------------------------------------
-- RECIPES / BILL OF MATERIALS
-- -----------------------------------------------------------------------------

create table public.ingredients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  -- base unit: ALL stored quantities (stock, recipe, PO) use this unit.
  unit text not null,
  current_stock numeric(14,2) not null default 0
    constraint ingredients_stock_nonnegative check (current_stock >= 0),
  min_stock numeric(14,2) not null default 0,
  purchase_price numeric(14,2) not null default 0,
  expiration_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_ingredients_active on public.ingredients(is_active);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  -- output produced by ONE batch of this recipe (in pcs)
  batch_output_qty numeric(14,2) not null default 1
    constraint recipes_output_positive check (batch_output_qty > 0),
  notes text,
  is_active boolean not null default true, -- the recipe version currently in use
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_recipes_product on public.recipes(product_id);

create table public.recipe_items (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  ingredient_id uuid not null references public.ingredients(id) on delete restrict,
  quantity numeric(14,4) not null
    constraint recipe_items_qty_positive check (quantity > 0),
  note text,
  unique (recipe_id, ingredient_id)
);

-- -----------------------------------------------------------------------------
-- INVENTORY MOVEMENTS (covers raw materials AND finished goods)
-- Every stock change must create exactly one row here.
-- -----------------------------------------------------------------------------

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  movement_type public.movement_type not null,
  item_type public.inventory_item_type not null,
  ingredient_id uuid references public.ingredients(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  quantity numeric(14,2) not null
    constraint movements_qty_positive check (quantity > 0),
  unit_cost numeric(14,2),
  reference_type public.movement_reference not null default 'manual',
  reference_id uuid,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  -- exactly one of ingredient_id / product_id must be set
  constraint movements_one_item check (
    (ingredient_id is not null)::int + (product_id is not null)::int = 1
  )
);

create index idx_movements_ingredient on public.inventory_movements(ingredient_id, created_at desc);
create index idx_movements_product on public.inventory_movements(product_id, created_at desc);
create index idx_movements_reference on public.inventory_movements(reference_type, reference_id);

-- -----------------------------------------------------------------------------
-- PRODUCTION
-- -----------------------------------------------------------------------------

create table public.production_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  product_id uuid not null references public.products(id) on delete restrict,
  recipe_id uuid references public.recipes(id) on delete set null,
  planned_batches numeric(14,2) not null
    constraint production_batches_positive check (planned_batches > 0),
  planned_qty numeric(14,2) not null,
  actual_qty numeric(14,2),
  status public.production_status not null default 'draft',
  scheduled_date date,
  started_at timestamptz,
  completed_at timestamptz,
  materials_consumed boolean not null default false, -- guards double stock deduction
  finished_stock_added boolean not null default false, -- guards double stock addition
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_production_status on public.production_orders(status, scheduled_date);

create table public.production_consumptions (
  id uuid primary key default gen_random_uuid(),
  production_order_id uuid not null references public.production_orders(id) on delete cascade,
  ingredient_id uuid not null references public.ingredients(id) on delete restrict,
  required_qty numeric(14,2) not null,
  consumed_qty numeric(14,2) not null,
  created_at timestamptz not null default now(),
  unique (production_order_id, ingredient_id)
);

-- -----------------------------------------------------------------------------
-- SUPPLY CHAIN
-- -----------------------------------------------------------------------------

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_person text,
  phone text,
  address text,
  category text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.purchase_requests (
  id uuid primary key default gen_random_uuid(),
  request_number text not null unique,
  status public.po_status not null default 'draft',
  production_order_id uuid references public.production_orders(id) on delete set null,
  converted_po_id uuid,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.purchase_request_items (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.purchase_requests(id) on delete cascade,
  ingredient_id uuid not null references public.ingredients(id) on delete restrict,
  required_qty numeric(14,2) not null,
  available_stock numeric(14,2) not null default 0,
  qty_to_purchase numeric(14,2) not null
    constraint pr_items_qty_positive check (qty_to_purchase > 0),
  unit text not null
);

create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  po_number text not null unique,
  supplier_id uuid references public.suppliers(id) on delete set null,
  purchase_request_id uuid references public.purchase_requests(id) on delete set null,
  order_date date not null default current_date,
  expected_delivery_date date,
  status public.po_status not null default 'draft',
  total_cost numeric(14,2) not null default 0,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_po_supplier on public.purchase_orders(supplier_id, order_date desc);

create table public.purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  po_id uuid not null references public.purchase_orders(id) on delete cascade,
  ingredient_id uuid not null references public.ingredients(id) on delete restrict,
  quantity numeric(14,2) not null
    constraint po_items_qty_positive check (quantity > 0),
  unit_price numeric(14,2) not null default 0
    constraint po_items_price_nonnegative check (unit_price >= 0),
  received_qty numeric(14,2) not null default 0,
  line_total numeric(14,2) not null default 0
);

create table public.goods_receipts (
  id uuid primary key default gen_random_uuid(),
  receipt_number text not null unique,
  po_id uuid not null references public.purchase_orders(id) on delete restrict,
  receipt_date date not null default current_date,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.goods_receipt_items (
  id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null references public.goods_receipts(id) on delete cascade,
  po_item_id uuid not null references public.purchase_order_items(id) on delete restrict,
  quantity_received numeric(14,2) not null
    constraint gr_items_qty_positive check (quantity_received > 0)
);

-- -----------------------------------------------------------------------------
-- SALES
-- -----------------------------------------------------------------------------

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references public.profiles(id) on delete set null,
  -- snapshot of customer info at order time (also supports walk-in/manual orders)
  customer_name text not null,
  customer_email text,
  customer_phone text,
  fulfillment public.fulfillment_type not null default 'pickup',
  address text,
  order_notes text,
  status public.order_status not null default 'pending',
  payment_status public.payment_status not null default 'unpaid',
  payment_method text default 'Manual Bank Transfer',
  subtotal numeric(14,2) not null default 0,
  discount_amount numeric(14,2) not null default 0,
  promo_id uuid,
  total numeric(14,2) not null default 0,
  stock_deducted boolean not null default false, -- guards double stock deduction
  revenue_recorded boolean not null default false, -- guards double income recording
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_orders_customer on public.orders(customer_id, created_at desc);
create index idx_orders_status on public.orders(status, created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null, -- snapshot
  unit_price numeric(14,2) not null,
  quantity numeric(14,2) not null
    constraint order_items_qty_positive check (quantity > 0),
  line_total numeric(14,2) not null
);

-- -----------------------------------------------------------------------------
-- CONSIGNMENT (Kantin FEB)
-- -----------------------------------------------------------------------------

create table public.consignment_batches (
  id uuid primary key default gen_random_uuid(),
  batch_number text not null unique,
  location_name text not null default 'Kantin FEB',
  deposit_date date not null default current_date,
  status public.consignment_status not null default 'prepared',
  commission_rate numeric(5,2) not null default 0
    constraint commission_rate_range check (commission_rate >= 0 and commission_rate <= 100),
  settled boolean not null default false, -- guards double settlement
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.consignment_items (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.consignment_batches(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  deposit_qty numeric(14,2) not null
    constraint consignment_deposit_positive check (deposit_qty > 0),
  sold_qty numeric(14,2) not null default 0
    constraint consignment_sold_nonnegative check (sold_qty >= 0),
  returned_qty numeric(14,2) not null default 0
    constraint consignment_returned_nonnegative check (returned_qty >= 0),
  selling_price numeric(14,2) not null default 0,
  deposited boolean not null default false, -- guards double stock deduction
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint consignment_qty_sane check (sold_qty + returned_qty <= deposit_qty)
);

create table public.consignment_settlements (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null unique references public.consignment_batches(id) on delete restrict,
  settlement_date date not null default current_date,
  gross_sales numeric(14,2) not null default 0,
  commission_amount numeric(14,2) not null default 0,
  net_amount numeric(14,2) not null default 0,
  notes text,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- FINANCE
-- -----------------------------------------------------------------------------

create table public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  is_active boolean not null default true
);

create table public.financial_transactions (
  id uuid primary key default gen_random_uuid(),
  transaction_type public.transaction_type not null,
  source public.transaction_source not null default 'manual',
  category text not null,
  amount numeric(14,2) not null
    constraint transactions_amount_positive check (amount > 0),
  transaction_date date not null default current_date,
  reference_type text,
  reference_id uuid,
  description text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index idx_transactions_date on public.financial_transactions(transaction_date desc);
create index idx_transactions_type on public.financial_transactions(transaction_type, transaction_date);
-- prevent duplicate auto-recorded transactions from the same source document
create unique index idx_transactions_no_dup
  on public.financial_transactions(reference_type, reference_id, transaction_type, category)
  where source <> 'manual';

-- -----------------------------------------------------------------------------
-- CRM
-- -----------------------------------------------------------------------------

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  discount_type public.discount_type not null default 'percentage',
  discount_value numeric(14,2) not null
    constraint promotions_value_positive check (discount_value > 0),
  min_purchase numeric(14,2) not null default 0,
  bundle_description text,
  start_date date,
  end_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  rating int not null
    constraint feedback_rating_range check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create index idx_feedback_product on public.feedback(product_id, created_at desc);

create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  category text not null,
  description text not null,
  status public.complaint_status not null default 'new',
  admin_response text,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_complaints_status on public.complaints(status, created_at desc);

-- editable business contact info (admin-managed; never hardcoded fake data)
create table public.site_settings (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- TRIGGERS: updated_at
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles','products','ingredients','recipes',
    'production_orders','suppliers','purchase_requests','purchase_orders',
    'orders','consignment_batches','consignment_items','promotions','complaints']
  loop
    execute format(
      'create trigger set_updated_at_%s before update on public.%I
       for each row execute function public.set_updated_at();', t, t);
  end loop;
end;
$$;
