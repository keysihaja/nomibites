-- =============================================================================
-- Nomibites — Migration 0005: Perbaikan registrasi pelanggan & RLS profil
-- Migration baru; migration lama sengaja tidak diubah.
-- =============================================================================

-- 1. Pastikan nama profil tidak kosong sehingga halaman user selalu bisa
--    menampilkan identitas pelanggan.
update public.profiles
   set full_name = 'Pelanggan'
 where trim(coalesce(full_name, '')) = '';

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conname = 'profiles_full_name_not_blank'
       and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_full_name_not_blank
      check (length(trim(full_name)) > 0);
  end if;
end;
$$;

-- 2. Trigger pembuatan profil: selalu role customer, ikut menyimpan phone,
--    dan aman jika dijalankan ulang.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_phone text;
begin
  v_full_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if v_full_name is null then
    v_full_name := nullif(split_part(coalesce(new.email, ''), '@', 1), '');
  end if;
  v_full_name := coalesce(v_full_name, 'Pelanggan');

  v_phone := nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), '');

  insert into public.profiles (id, full_name, phone, role)
  values (new.id, v_full_name, v_phone, 'customer'::public.user_role)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. RLS profil: user hanya bisa melihat/mengubah profilnya sendiri,
--    admin boleh melihat semua. Insert hanya untuk profil sendiri dengan
--    role customer (form tidak boleh membuat akun admin).
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_insert_own_customer" on public.profiles;
create policy "profiles_insert_own_customer" on public.profiles
  for insert to authenticated
  with check (id = auth.uid() and role = 'customer'::public.user_role);

-- 4. Pastikan trigger anti eskalasi role tetap aktif setelah policy diubah.
drop trigger if exists prevent_role_escalation_trg on public.profiles;
create trigger prevent_role_escalation_trg
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- 5. Pastikan user page bisa membaca profil dan relasi pesanannya.
create index if not exists idx_orders_customer_id on public.orders(customer_id);
create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_feedback_customer_id on public.feedback(customer_id);
create index if not exists idx_complaints_customer_id on public.complaints(customer_id);
