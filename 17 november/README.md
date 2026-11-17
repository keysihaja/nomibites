# Milestone — 17 November 2026

Dokumentasi capaian dan status pengembangan sistem **Nomibites (Bites Numi Bakery Management System)** per tanggal **17 November 2026**.

---

## 📋 Ringkasan Pengerjaan

Pada tanggal 17 November 2026, sistem **Nomibites** telah berhasil diselesaikan secara penuh dengan integrasi menyeluruh antara **ERP, SCM, dan CRM**:

### 1. Modul ERP (Enterprise Resource Planning)
- [x] **Dashboard Overview (`/admin`)**: Summary cards, grafik tren arus kas (Recharts), peringatan bahan menipis, pesanan terbaru.
- [x] **Product Management (`/admin/products`)**: Pengelolaan varian Brownies Choco Chip, Oreo, dan Cookies.
- [x] **Recipe & BOM Management (`/admin/recipes`)**: Resep dinamis per batch produksi 2 loyang brownies dengan konversi satuan.
- [x] **Automatic Material Calculator (`/admin/production`)**: Otomatisasi perhitungan kebutuhan bahan baku vs stok riil dan pembuatan *Purchase Request (PR)* otomatis.
- [x] **Inventory Management (`/admin/inventory`)**: Pencatatan stok bahan baku & produk jadi, penyesuaian stok (*stock opname*), dan audit log pergerakan stok.
- [x] **Consignment Sales Kantin FEB (`/admin/consignment`)**: Modul khusus penitipan produk di Kantin FEB UNDIP, pelaporan sisa/terjual, dan kalkulasi settlement komisi.
- [x] **Sales Management (`/admin/sales`)**: Pemantauan dan konfirmasi pesanan pelanggan online.
- [x] **Financial Management (`/admin/finance`)**: Laporan laba rugi riil, arus kas masuk/keluar, dan ekspor data CSV.

### 2. Modul SCM (Supply Chain Management)
- [x] **Supplier Management (`/admin/suppliers`)**: Database toko bahan kue (seperti Toko Sri Rejeki Banyumanik) beserta kontak dan alamat.
- [x] **Procurement & Purchase Order (`/admin/procurement`)**: Alur PO terintegrasi rekomendasi kalkulator dan penerimaan barang (*Goods Receipt*) parsial yang langsung mengupdate stok dan beban keuangan.

### 3. Modul CRM & Customer Facing Website
- [x] **Customer Database (`/admin/customers`)**: Database pelanggan terdaftar dengan identifikasi pembeli kantin sebagai *Anonymous / Walk-in Customer*.
- [x] **Feedback & Complaint Management (`/admin/feedback`)**: Pelacakan keluhan pelanggan dan ulasan produk.
- [x] **Promotions Management (`/admin/promotions`)**: Kupon diskon dan promosi bundling.
- [x] **Storefront Website**:
  - Landing page bertema *Warm Chocolate & Cream* dengan slogan *"Sweet Moments, Baked with Love"*.
  - Katalog Menu (`/catalog`) & Detail Produk (`/products/[id]`).
  - Keranjang Belanja (`/cart`) & Checkout (`/checkout`) dengan instruksi transfer manual / cash pickup.
  - Portal Akun Pelanggan (`/account`) & Formulir Kontak / Ulasan (`/contact`).

### 4. Database & Deployment
- [x] Skema database Supabase PostgreSQL (`supabase/migrations/0001_core_schema.sql` s/d `0004_seed.sql`).
- [x] Pengaturan Row Level Security (RLS) dan validasi hak akses admin.
- [x] Repositori Git terhubung ke GitHub: [https://github.com/keysihaja/nomibites.git](https://github.com/keysihaja/nomibites.git).
