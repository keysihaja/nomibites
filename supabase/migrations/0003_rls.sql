-- =============================================================================
-- Nomibites — Migration 0003: Row Level Security & Privileges
-- Admin = full access to internal data. Customers = only their own data.
-- Public (anon) = catalog, active promotions, site settings, product reviews.
-- =============================================================================

alter table public.profiles              enable row level security;
alter table public.product_categories    enable row level security;
alter table public.products              enable row level security;
alter table public.ingredients           enable row level security;
alter table public.recipes               enable row level security;
alter table public.recipe_items          enable row level security;
alter table public.inventory_movements   enable row level security;
alter table public.production_orders     enable row level security;
alter table public.production_consumptions enable row level security;
alter table public.suppliers             enable row level security;
alter table public.purchase_requests     enable row level security;
alter table public.purchase_request_items enable row level security;
alter table public.purchase_orders       enable row level security;
alter table public.purchase_order_items  enable row level security;
alter table public.goods_receipts        enable row level security;
alter table public.goods_receipt_items   enable row level security;
alter table public.orders                enable row level security;
alter table public.order_items           enable row level security;
alter table public.consignment_batches   enable row level security;
alter table public.consignment_items     enable row level security;
alter table public.consignment_settlements enable row level security;
alter table public.expense_categories    enable row level security;
alter table public.financial_transactions enable row level security;
alter table public.promotions            enable row level security;
alter table public.feedback              enable row level security;
alter table public.complaints            enable row level security;
alter table public.site_settings         enable row level security;

-- PROFILES --------------------------------------------------------------------
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- role escalation guard: only admins may change someone's role
create or replace function public.prevent_role_escalation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role <> old.role and not public.is_admin() then
    raise exception 'Only admins can change user roles';
  end if;
  return new;
end;
$$;

create trigger prevent_role_escalation_trg
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- PUBLIC CATALOG ----------------------------------------------------------------
create policy "categories_select_public" on public.product_categories
  for select using (true);

create policy "categories_write_admin" on public.product_categories
  for all using (public.is_admin()) with check (public.is_admin());

-- public sees active products only; admin sees everything
create policy "products_select_public" on public.products
  for select using (is_active = true);

create policy "products_admin_all" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

-- PROMOTIONS --------------------------------------------------------------------
create policy "promotions_select_public" on public.promotions
  for select using (is_active = true);

create policy "promotions_admin_all" on public.promotions
  for all using (public.is_admin()) with check (public.is_admin());

-- SITE SETTINGS ------------------------------------------------------------------
create policy "settings_select_public" on public.site_settings
  for select using (true);

create policy "settings_admin_write" on public.site_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- INTERNAL BUSINESS DATA — ADMIN ONLY --------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'ingredients','recipes','recipe_items','inventory_movements',
    'production_orders','production_consumptions',
    'suppliers','purchase_requests','purchase_request_items',
    'purchase_orders','purchase_order_items',
    'goods_receipts','goods_receipt_items',
    'consignment_batches','consignment_items','consignment_settlements',
    'expense_categories','financial_transactions']
  loop
    execute format(
      'create policy "%s_admin_all" on public.%I for all
         using (public.is_admin()) with check (public.is_admin());', t, t);
  end loop;
end;
$$;

-- ORDERS ---------------------------------------------------------------------------
-- customers create their own orders; they only ever see their own orders
create policy "orders_insert_own" on public.orders
  for insert with check (customer_id = auth.uid());

create policy "orders_select_own_or_admin" on public.orders
  for select using (customer_id = auth.uid() or public.is_admin());

create policy "orders_admin_update" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

create policy "order_items_select_own_or_admin" on public.order_items
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.customer_id = auth.uid()
    )
  );

create policy "order_items_insert_own" on public.order_items
  for insert with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.customer_id = auth.uid()
    )
  );

create policy "order_items_admin_all" on public.order_items
  for all using (public.is_admin()) with check (public.is_admin());

-- FEEDBACK & COMPLAINTS --------------------------------------------------------------
-- reviews are public (shown on product pages); complaints are private
create policy "feedback_select_public" on public.feedback
  for select using (true);

create policy "feedback_insert_own" on public.feedback
  for insert with check (customer_id = auth.uid());

create policy "feedback_admin_all" on public.feedback
  for all using (public.is_admin()) with check (public.is_admin());

create policy "complaints_select_own_or_admin" on public.complaints
  for select using (customer_id = auth.uid() or public.is_admin());

create policy "complaints_insert_own" on public.complaints
  for insert with check (customer_id = auth.uid());

create policy "complaints_admin_update" on public.complaints
  for update using (public.is_admin()) with check (public.is_admin());

-- STORAGE: product images bucket -----------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "product_images_public_read" on storage.objects
  for select using (bucket_id = 'product-images');

create policy "product_images_admin_write" on storage.objects
  for all using (
    bucket_id = 'product-images' and public.is_admin()
  ) with check (bucket_id = 'product-images' and public.is_admin());

-- FUNCTION PRIVILEGES ------------------------------------------------------------------
-- internal helpers are never callable directly
revoke execute on function public._apply_movement(
  public.movement_type, public.inventory_item_type, uuid, uuid,
  numeric, numeric, public.movement_reference, uuid, text)
  from public, anon, authenticated;

revoke execute on function public.generate_doc_number(text)
  from public, anon, authenticated;

revoke execute on function public.is_admin() from public, anon;
