-- =============================================================================
-- Nomibites — Migration 0004: Initial Data (from Bites Numi interview)
-- ONLY confirmed facts are seeded. Prices, recipes, quantities, commission
-- rates and contacts are intentionally left for the Admin to fill in.
-- =============================================================================

-- Product categories (interview: Brownies & Cookies) ---------------------------
insert into public.product_categories (name, slug, description) values
  ('Brownies', 'brownies', 'Fudge brownies variants'),
  ('Cookies',  'cookies',  'Cookies variants');

-- Initial products (interview). Prices stay 0 & unavailable until Admin sets them.
insert into public.products (name, slug, variant, category_id, description, selling_price, is_available)
select v.name, v.slug, v.variant, c.id, v.description, 0, false
from (values
  ('Fudge Brownies Choco Chip', 'fudge-brownies-choco-chip', 'Choco Chip',
   'Brownies', 'Fudge brownies with choco chip. Made by Bites Numi.', 'Brownies'),
  ('Fudge Brownies Oreo', 'fudge-brownies-oreo', 'Oreo',
   'Brownies', 'Fudge brownies with Oreo. Made by Bites Numi.', 'Brownies'),
  ('Cookies', 'cookies', 'Original',
   'Cookies', 'Bites Numi cookies.', 'Cookies')
) as v(name, slug, variant, category, description)
join public.product_categories c on c.name = v.category;

-- Raw materials mentioned in the interview. Stocks/prices start at 0 —
-- the Admin sets real values via Stock Opname / Inventory.
insert into public.ingredients (name, category, unit) values
  ('Tepung', 'Bahan Kering', 'gram'),
  ('Gula', 'Bahan Kering', 'gram'),
  ('Cokelat', 'Bahan Kering', 'gram'),
  ('Butter', 'Bahan Dingin', 'gram'),
  ('Telur', 'Bahan Dingin', 'pcs'),
  ('Choco Chip', 'Bahan Kering', 'gram'),
  ('Oreo', 'Bahan Kering', 'gram');

-- Supplier mentioned in the interview (NOT permanent — Admin can add more) ------
insert into public.suppliers (name, category, notes) values
  ('Toko Sri Rejeki Banyumanik', 'Toko Bahan Kue',
   'Tempat pembelian bahan baku yang biasa digunakan. Kontak & alamat lengkap diisi Admin.');

-- Expense categories (aligned with the interview's cost types) -------------------
insert into public.expense_categories (name) values
  ('Raw Material Purchase'),
  ('Packaging'),
  ('Operations'),
  ('Marketing'),
  ('Canteen Commission'),
  ('Other');

-- Business contact info: intentionally empty. Admin fills real values in Settings.
insert into public.site_settings (key, value) values
  ('contact_whatsapp', '+6281239982218'),
  ('contact_instagram', ''),
  ('contact_email', ''),
  ('contact_address', ''),
  ('store_note', '');
