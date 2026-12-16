-- Migration 0006: public order code (random) for tracking/display
-- Tidak menghapus data/tabel yang ada.

alter table public.orders
  add column if not exists public_code text;

-- Backfill data lama (best-effort)
update public.orders
set public_code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
where public_code is null;

create unique index if not exists orders_public_code_key on public.orders(public_code);
alter table public.orders
  alter column public_code set not null;
