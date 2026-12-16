-- =============================================================================
-- Nomibites — Migration 0006: Katalog menjadi 2 produk brownies
-- Migration baru; migration lama tidak diubah.
--
-- Harga, deskripsi, stok, dan kategori dipertahankan dari data yang sudah ada.
-- Produk lain dinonaktifkan (tidak dihapus) agar tidak merusak riwayat order.
-- =============================================================================

-- 1. Fudge Brownies Classic -> Whole Fudgy Brownies ---------------------------
update public.products
   set name        = 'Whole Fudgy Brownies',
       slug        = 'whole-fudgy-brownies',
       image_url   = '/images/whole-fudgy-brownies.jpeg',
       is_active   = true,
       is_available = true,
       updated_at  = now()
 where slug = 'fudge-brownies-classic';

-- 2. Fudge Brownies Choco Chip -> Fudgy Brownies in Pieces --------------------
update public.products
   set name        = 'Fudgy Brownies in Pieces',
       slug        = 'fudgy-brownies-in-pieces',
       image_url   = '/images/fudgy-brownies-in-pieces.jpeg',
       is_active   = true,
       is_available = true,
       updated_at  = now()
 where slug = 'fudge-brownies-choco-chip';

-- 3. Sembunyikan produk lain dari katalog ------------------------------------
update public.products
   set is_active    = false,
       is_available = false,
       updated_at   = now()
 where slug not in ('whole-fudgy-brownies', 'fudgy-brownies-in-pieces');
