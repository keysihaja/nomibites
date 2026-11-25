-- =============================================================================
-- Neon compatibility fixes applied AFTER 0001_core_schema.sql.
-- =============================================================================

-- Some existing pages read orders.total_amount while the schema stores `total`.
alter table public.orders add column if not exists total_amount numeric(14,2)
  generated always as (total) stored;
