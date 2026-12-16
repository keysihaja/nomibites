-- Migration 0005: pickup scheduling + terms acceptance
-- Tidak menghapus data/tabel yang ada.

alter table public.orders
  add column if not exists pickup_date date null,
  add column if not exists pickup_time text null,
  add column if not exists terms_accepted boolean not null default false;
