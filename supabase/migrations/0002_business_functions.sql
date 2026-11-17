-- =============================================================================
-- Nomibites — Migration 0002: Business Logic Functions
-- All stock/finance mutations go through these SECURITY DEFINER functions so
-- that multi-table operations are atomic and impossible to double-apply.
-- =============================================================================

-- Helper: current user is admin? ------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Document number generator: e.g. PRD-251117-A1B2 ---------------------------------
create sequence if not exists public.doc_number_seq;

create or replace function public.generate_doc_number(p_prefix text)
returns text
language sql
security definer set search_path = public
as $$
  select p_prefix || '-' || to_char(now(), 'YYMMDD') || '-'
    || lpad(nextval('public.doc_number_seq')::text, 4, '0');
$$;

-- Internal helper: create an inventory movement + update stock atomically --------
create or replace function public._apply_movement(
  p_movement_type public.movement_type,
  p_item_type public.inventory_item_type,
  p_ingredient_id uuid,
  p_product_id uuid,
  p_quantity numeric,
  p_unit_cost numeric,
  p_reference_type public.movement_reference,
  p_reference_id uuid,
  p_notes text
)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if p_item_type = 'raw_material' then
    update public.ingredients
      set current_stock = case
            when p_movement_type = 'in' then current_stock + p_quantity
            when p_movement_type = 'out' then current_stock - p_quantity
            else current_stock
          end,
          updated_at = now()
      where id = p_ingredient_id;
    if not found then raise exception 'Ingredient not found'; end if;
  else
    update public.products
      set stock_qty = case
            when p_movement_type = 'in' then stock_qty + p_quantity
            when p_movement_type = 'out' then stock_qty - p_quantity
            else stock_qty
          end,
          updated_at = now()
      where id = p_product_id;
    if not found then raise exception 'Product not found'; end if;
  end if;

  insert into public.inventory_movements
    (movement_type, item_type, ingredient_id, product_id, quantity,
     unit_cost, reference_type, reference_id, notes, created_by)
  values
    (p_movement_type, p_item_type, p_ingredient_id, p_product_id, p_quantity,
     p_unit_cost, p_reference_type, p_reference_id, p_notes, auth.uid());
end;
$$;

-- =============================================================================
-- PRODUCTION
-- =============================================================================

-- Start production: consume raw materials (recipe × batches), exactly once.
create or replace function public.start_production(p_order_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_order public.production_orders%rowtype;
  v_item record;
  v_required numeric;
  v_stock numeric;
  v_missing text := '';
begin
  if not public.is_admin() then raise exception 'Only admins can perform this operation'; end if;
  select * into v_order from public.production_orders
    where id = p_order_id for update;
  if not found then raise exception 'Production order not found'; end if;
  if v_order.status not in ('draft', 'planned') then
    raise exception 'Only draft/planned production orders can be started (current: %)', v_order.status;
  end if;
  if v_order.materials_consumed then
    raise exception 'Materials already consumed for this order';
  end if;
  if v_order.recipe_id is null then
    raise exception 'This production order has no recipe attached';
  end if;

  -- validate sufficient stock first (all-or-nothing)
  for v_item in
    select ri.ingredient_id, ri.quantity, i.name, i.current_stock
    from public.recipe_items ri
    join public.ingredients i on i.id = ri.ingredient_id
    where ri.recipe_id = v_order.recipe_id
  loop
    v_required := v_item.quantity * v_order.planned_batches;
    if v_item.current_stock < v_required then
      v_missing := v_missing || format('  • %s: need %s, have %s\n',
        v_item.name, v_required, v_item.current_stock);
    end if;
  end loop;

  if v_missing <> '' then
    raise exception 'Insufficient raw materials:\n%', v_missing;
  end if;

  -- consume materials
  for v_item in
    select ri.ingredient_id, ri.quantity
    from public.recipe_items ri
    where ri.recipe_id = v_order.recipe_id
  loop
    v_required := v_item.quantity * v_order.planned_batches;
    insert into public.production_consumptions
      (production_order_id, ingredient_id, required_qty, consumed_qty)
    values (p_order_id, v_item.ingredient_id, v_required, v_required);

    perform public._apply_movement('out', 'raw_material', v_item.ingredient_id, null,
      v_required, null, 'production', p_order_id,
      'Material consumption for ' || v_order.order_number);
  end loop;

  update public.production_orders
    set status = 'in_progress', materials_consumed = true,
        started_at = now(), actual_qty = null, updated_at = now()
    where id = p_order_id;
end;
$$;

-- Complete production: add actual output to finished-goods stock, once.
create or replace function public.complete_production(p_order_id uuid, p_actual_qty numeric)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_order public.production_orders%rowtype;
begin
  if not public.is_admin() then raise exception 'Only admins can perform this operation'; end if;
  if p_actual_qty is null or p_actual_qty <= 0 then
    raise exception 'Actual output must be greater than 0';
  end if;

  select * into v_order from public.production_orders
    where id = p_order_id for update;
  if not found then raise exception 'Production order not found'; end if;
  if v_order.status <> 'in_progress' then
    raise exception 'Only in-progress production can be completed (current: %)', v_order.status;
  end if;
  if v_order.finished_stock_added then
    raise exception 'Finished stock already added for this order';
  end if;

  perform public._apply_movement('in', 'finished_goods', null, v_order.product_id,
    p_actual_qty, null, 'production', p_order_id,
    'Finished output for ' || v_order.order_number);

  update public.production_orders
    set status = 'completed', actual_qty = p_actual_qty,
        finished_stock_added = true, completed_at = now(), updated_at = now()
    where id = p_order_id;
end;
$$;

-- Cancel production: reverse whatever was already applied (never both twice).
create or replace function public.cancel_production(p_order_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_order public.production_orders%rowtype;
  v_item record;
begin
  if not public.is_admin() then raise exception 'Only admins can perform this operation'; end if;
  select * into v_order from public.production_orders
    where id = p_order_id for update;
  if not found then raise exception 'Production order not found'; end if;
  if v_order.status in ('completed', 'cancelled') then
    raise exception 'A % production order cannot be cancelled', v_order.status;
  end if;

  -- reverse material consumption if it happened
  if v_order.materials_consumed then
    for v_item in
      select ingredient_id, consumed_qty from public.production_consumptions
      where production_order_id = p_order_id
    loop
      perform public._apply_movement('in', 'raw_material', v_item.ingredient_id, null,
        v_item.consumed_qty, null, 'production_reversal', p_order_id,
        'Stock reversal: cancellation of ' || v_order.order_number);
    end loop;
    delete from public.production_consumptions where production_order_id = p_order_id;
  end if;

  -- reverse finished stock if completion already added it (should not happen
  -- since completed cannot be cancelled, but kept as a safety net)
  if v_order.finished_stock_added and v_order.actual_qty is not null then
    perform public._apply_movement('out', 'finished_goods', null, v_order.product_id,
      v_order.actual_qty, null, 'production_reversal', p_order_id,
      'Stock reversal: output of ' || v_order.order_number);
  end if;

  update public.production_orders
    set status = 'cancelled', updated_at = now()
    where id = p_order_id;
end;
$$;

-- =============================================================================
-- PROCUREMENT — Goods receiving (supports partial receipts)
-- =============================================================================

create or replace function public.receive_goods(
  p_po_id uuid,
  p_items jsonb, -- [{"po_item_id": "...", "quantity": 10}]
  p_notes text default null
)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  v_po public.purchase_orders%rowtype;
  v_receipt_id uuid;
  v_line public.purchase_order_items%rowtype;
  v_elem jsonb;
  v_qty numeric;
  v_value numeric := 0;
  v_all_received boolean;
begin
  if not public.is_admin() then raise exception 'Only admins can perform this operation'; end if;
  select * into v_po from public.purchase_orders where id = p_po_id for update;
  if not found then raise exception 'Purchase order not found'; end if;
  if v_po.status not in ('ordered', 'partially_received') then
    raise exception 'Goods can only be received for ordered/partially-received POs (current: %)', v_po.status;
  end if;

  insert into public.goods_receipts (receipt_number, po_id, notes, created_by)
  values (public.generate_doc_number('GR'), p_po_id, p_notes, auth.uid())
  returning id into v_receipt_id;

  for v_elem in select * from jsonb_array_elements(p_items)
  loop
    select * into v_line from public.purchase_order_items
      where id = (v_elem ->> 'po_item_id')::uuid and po_id = p_po_id for update;
    if not found then raise exception 'PO item not found'; end if;

    v_qty := (v_elem ->> 'quantity')::numeric;
    if v_qty <= 0 then raise exception 'Received quantity must be positive'; end if;
    if v_line.received_qty + v_qty > v_line.quantity then
      raise exception 'Received quantity (% + %) exceeds ordered quantity % for a PO line',
        v_line.received_qty, v_qty, v_line.quantity;
    end if;

    update public.purchase_order_items
      set received_qty = received_qty + v_qty
      where id = v_line.id;

    insert into public.goods_receipt_items (receipt_id, po_item_id, quantity_received)
    values (v_receipt_id, v_line.id, v_qty);

    -- stock in at actual purchase price
    perform public._apply_movement('in', 'raw_material', v_line.ingredient_id, null,
      v_qty, v_line.unit_price, 'purchase', v_receipt_id,
      'Goods receipt for ' || v_po.po_number);

    v_value := v_value + v_qty * v_line.unit_price;
  end loop;

  -- update PO status
  select bool_and(received_qty >= quantity) into v_all_received
    from public.purchase_order_items where po_id = p_po_id;

  update public.purchase_orders
    set status = case when v_all_received then 'received' else 'partially_received' end,
        total_cost = (select coalesce(sum(quantity * unit_price), 0)
                      from public.purchase_order_items where po_id = p_po_id),
        updated_at = now()
    where id = p_po_id;

  -- record purchase expense ONCE per receipt, at the value actually received
  if v_value > 0 then
    insert into public.financial_transactions
      (transaction_type, source, category, amount, transaction_date,
       reference_type, reference_id, description, created_by)
    values
      ('expense', 'procurement', 'Raw Material Purchase', v_value, current_date,
       'goods_receipt', v_receipt_id, 'Purchase received for ' || v_po.po_number, auth.uid());
  end if;

  return v_receipt_id;
end;
$$;

-- =============================================================================
-- SALES — Website orders
-- =============================================================================

-- Confirm an order: deduct finished-goods stock exactly once.
create or replace function public.confirm_order(p_order_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_missing text := '';
begin
  if not public.is_admin() then raise exception 'Only admins can perform this operation'; end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if v_order.status <> 'pending' then
    raise exception 'Only pending orders can be confirmed (current: %)', v_order.status;
  end if;
  if v_order.stock_deducted then
    raise exception 'Stock already deducted for this order';
  end if;

  for v_item in
    select oi.product_id, oi.quantity, oi.product_name, p.stock_qty
    from public.order_items oi
    join public.products p on p.id = oi.product_id
    where oi.order_id = p_order_id
  loop
    if v_item.stock_qty < v_item.quantity then
      v_missing := v_missing || format('  • %s: need %s, have %s\n',
        v_item.product_name, v_item.quantity, v_item.stock_qty);
    end if;
  end loop;

  if v_missing <> '' then
    raise exception 'Insufficient finished-goods stock:\n%', v_missing;
  end if;

  for v_item in
    select product_id, quantity from public.order_items where order_id = p_order_id
  loop
    perform public._apply_movement('out', 'finished_goods', null, v_item.product_id,
      v_item.quantity, null, 'order', p_order_id,
      'Order confirmed: ' || v_order.order_number);
  end loop;

  update public.orders
    set status = 'confirmed', stock_deducted = true, updated_at = now()
    where id = p_order_id;
end;
$$;

-- Complete an order + record payment: record income exactly once.
create or replace function public.complete_order(p_order_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  if not public.is_admin() then raise exception 'Only admins can perform this operation'; end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if v_order.status in ('completed', 'cancelled') then
    raise exception 'Order is already %', v_order.status;
  end if;
  if not v_order.stock_deducted then
    raise exception 'Order must be confirmed before completion';
  end if;

  update public.orders
    set status = 'completed', payment_status = 'paid', updated_at = now()
    where id = p_order_id;

  -- income recorded once (unique index also guards reference duplicates)
  if not v_order.revenue_recorded then
    insert into public.financial_transactions
      (transaction_type, source, category, amount, transaction_date,
       reference_type, reference_id, description, created_by)
    values
      ('income', 'sales', 'Online Sales', v_order.total, current_date,
       'order', p_order_id, 'Order completed: ' || v_order.order_number, auth.uid());
  end if;

  update public.orders set revenue_recorded = true, updated_at = now() where id = p_order_id;
end;
$$;

-- Cancel an order: release reserved stock if it was deducted.
create or replace function public.cancel_order(p_order_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  if not public.is_admin() then raise exception 'Only admins can perform this operation'; end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if v_order.status in ('completed', 'cancelled') then
    raise exception 'A % order cannot be cancelled', v_order.status;
  end if;

  if v_order.stock_deducted then
    for v_item in
      select product_id, quantity from public.order_items where order_id = p_order_id
    loop
      perform public._apply_movement('in', 'finished_goods', null, v_item.product_id,
        v_item.quantity, null, 'order_release', p_order_id,
        'Stock released: cancellation of ' || v_order.order_number);
    end loop;
  end if;

  update public.orders
    set status = 'cancelled', updated_at = now()
    where id = p_order_id;
end;
$$;

-- =============================================================================
-- CONSIGNMENT (Kantin FEB)
-- =============================================================================

-- Deposit a prepared batch: move finished goods out of warehouse, once.
create or replace function public.deposit_consignment(p_batch_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_batch public.consignment_batches%rowtype;
  v_item record;
begin
  if not public.is_admin() then raise exception 'Only admins can perform this operation'; end if;
  select * into v_batch from public.consignment_batches where id = p_batch_id for update;
  if not found then raise exception 'Consignment batch not found'; end if;
  if v_batch.status <> 'prepared' then
    raise exception 'Only prepared batches can be deposited (current: %)', v_batch.status;
  end if;

  for v_item in
    select id, product_id, deposit_qty from public.consignment_items
    where batch_id = p_batch_id and deposited = false for update
  loop
    perform public._apply_movement('out', 'finished_goods', null, v_item.product_id,
      v_item.deposit_qty, null, 'consignment_deposit', p_batch_id,
      'Consignment deposit: ' || v_batch.batch_number);
    update public.consignment_items set deposited = true, updated_at = now()
      where id = v_item.id;
  end loop;

  update public.consignment_batches set status = 'deposited', updated_at = now()
    where id = p_batch_id;
end;
$$;

-- Report sales results for a deposited batch.
-- p_items: [{"item_id": "...", "sold_qty": 5, "returned_qty": 2}]
-- Returned goods go back into warehouse stock (they were never sold).
create or replace function public.report_consignment_results(
  p_batch_id uuid,
  p_items jsonb
)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_batch public.consignment_batches%rowtype;
  v_item public.consignment_items%rowtype;
  v_elem jsonb;
  v_sold numeric;
  v_returned numeric;
  v_all_sold_out boolean;
begin
  if not public.is_admin() then raise exception 'Only admins can perform this operation'; end if;
  select * into v_batch from public.consignment_batches where id = p_batch_id for update;
  if not found then raise exception 'Consignment batch not found'; end if;
  if v_batch.status not in ('deposited', 'partially_sold') then
    raise exception 'Results can only be reported for deposited batches (current: %)', v_batch.status;
  end if;
  if v_batch.settled then
    raise exception 'This batch is already settled';
  end if;

  for v_elem in select * from jsonb_array_elements(p_items)
  loop
    select * into v_item from public.consignment_items
      where id = (v_elem ->> 'item_id')::uuid and batch_id = p_batch_id for update;
    if not found then raise exception 'Consignment item not found'; end if;

    v_sold := coalesce((v_elem ->> 'sold_qty')::numeric, 0);
    v_returned := coalesce((v_elem ->> 'returned_qty')::numeric, 0);

    if v_sold < 0 or v_returned < 0 then
      raise exception 'Quantities cannot be negative';
    end if;
    if v_item.sold_qty + v_item.returned_qty + v_sold + v_returned > v_item.deposit_qty then
      raise exception 'Sold + returned cannot exceed deposited quantity for a consignment item';
    end if;

    -- stock back in for returned units (movement, not a sale)
    if v_returned > 0 then
      perform public._apply_movement('in', 'finished_goods', null, v_item.product_id,
        v_returned, null, 'consignment_return', p_batch_id,
        'Consignment return: ' || v_batch.batch_number);
    end if;

    update public.consignment_items
      set sold_qty = sold_qty + v_sold,
          returned_qty = returned_qty + v_returned,
          updated_at = now()
      where id = v_item.id;
  end loop;

  select bool_and(sold_qty >= deposit_qty) into v_all_sold_out
    from public.consignment_items where batch_id = p_batch_id;

  update public.consignment_batches
    set status = case
          when v_all_sold_out then 'sold_out'
          else 'partially_sold'
        end,
        updated_at = now()
    where id = p_batch_id;
end;
$$;

-- Settle a batch: compute commission and record finance entries exactly once.
create or replace function public.settle_consignment(p_batch_id uuid, p_notes text default null)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_batch public.consignment_batches%rowtype;
  v_gross numeric := 0;
  v_commission numeric := 0;
  v_net numeric;
  v_settlement_id uuid;
begin
  if not public.is_admin() then raise exception 'Only admins can perform this operation'; end if;
  select * into v_batch from public.consignment_batches where id = p_batch_id for update;
  if not found then raise exception 'Consignment batch not found'; end if;
  if v_batch.settled then
    raise exception 'This batch has already been settled';
  end if;
  if v_batch.status not in ('partially_sold', 'sold_out') then
    raise exception 'Only sold batches can be settled (current: %)', v_batch.status;
  end if;

  select coalesce(sum(sold_qty * selling_price), 0) into v_gross
    from public.consignment_items where batch_id = p_batch_id;

  if v_gross <= 0 then
    raise exception 'Nothing sold in this batch — nothing to settle';
  end if;

  v_commission := round(v_gross * v_batch.commission_rate / 100, 2);
  v_net := v_gross - v_commission;

  insert into public.consignment_settlements
    (batch_id, gross_sales, commission_amount, net_amount, notes)
  values (p_batch_id, v_gross, v_commission, v_net, p_notes)
  returning id into v_settlement_id;

  -- income = gross sales; commission = selling expense (no double counting:
  -- unique index on (reference_type, reference_id, transaction_type, category))
  insert into public.financial_transactions
    (transaction_type, source, category, amount, transaction_date,
     reference_type, reference_id, description, created_by)
  values
    ('income', 'consignment', 'Consignment Sales', v_gross, current_date,
     'consignment_settlement', v_settlement_id,
     'Consignment settlement: ' || v_batch.batch_number, auth.uid()),
    ('expense', 'consignment', 'Canteen Commission', v_commission, current_date,
     'consignment_settlement', v_settlement_id,
     'Kantin commission for ' || v_batch.batch_number, auth.uid());

  update public.consignment_batches
    set status = 'settled', settled = true, updated_at = now()
    where id = p_batch_id;
end;
$$;
