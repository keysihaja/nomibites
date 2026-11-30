# 🍰 Nomibites — Integrated Business Management System (ERP, SCM, CRM)

> **"Sweet Moments, Baked with Love."**  
> Sistem pengelolaan bisnis terintegrasi untuk **Nomibites** (Semarang) — camilan manis untuk mahasiswa setelah jam kuliah.

[![Live Production](https://img.shields.io/badge/Production%20URL-nomibitess.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://nomibitess.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-14.2.13-black?style=flat&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=flat&logo=tailwind-css)](https://tailwindcss.com/)
[![Neon](https://img.shields.io/badge/Neon-PostgreSQL-00E599?style=flat&logo=postgresql)](https://neon.tech/)

---

> 🚀 **Live Production Deployment:** [https://nomibitess.vercel.app/](https://nomibitess.vercel.app/)

---

## 📌 Latar Belakang & Kebutuhan Bisnis

**Nomibites** menjual camilan manis dalam porsi satuan (menu satuan) dengan produk utama:
1. **Fudge Brownies Choco Chip**
2. **Fudge Brownies Oreo**
3. **Fudge Brownies Classic**
4. **Cookies Choco Chip** (harga menyusul)
5. **Cookies Oreo Crunch** (harga menyusul)

Karakteristik operasional yang diintegrasikan dalam Nomibites:
*   **Target Pasar Utama:** Mahasiswa (khususnya mahasiswa FEB Universitas Diponegoro / UNDIP) dan pelanggan umum Semarang.
*   **Multi-Channel Sales:**
    *   **Konsinyasi Kantin FEB:** Penitipan produk harian di kantin kampus dengan sistem komisi dan rekonsiliasi (*settlement*) produk terjual/kembali.
    *   **Pemesanan Online / Website:** Katalog publik, keranjang belanja, kupon diskon, dan checkout dengan konfirmasi transfer manual / cash pickup.
*   **Kapasitas Produksi:** 1 batch oven menghasilkan 2 loyang brownies.
*   **Pengadaan Bahan Baku:** Pembelian bahan di toko pemasok lokal (seperti *Toko Sri Rejeki Banyumanik*).
*   **Automatic Material Calculator:** Otomatisasi perhitungan kebutuhan bahan baku berdasarkan Bill of Materials (BOM) dan perbandingan real-time terhadap stok aktual untuk menghasilkan rekomendasi pengadaan (*Purchase Request / PO*).

---

## 🏗️ Arsitektur Sistem & Modul Utama

```
                      ┌───────────────────────────────────────┐
                      │        NOMIBITES WEB PLATFORM         │
                      └──────────────────┬────────────────────┘
                                         │
         ┌───────────────────────────────┼───────────────────────────────┐
         │                               │                               │
         ▼                               ▼                               ▼
  ┌──────────────┐               ┌──────────────┐                ┌──────────────┐
  │  MODUL ERP   │               │  MODUL SCM   │                │  MODUL CRM   │
  └──────┬───────┘               └──────┬───────┘                └──────┬───────┘
         │                               │                               │
  • Overview Dashboard           • Supplier Management           • Customer Database
  • Product Management             (Toko Sri Rejeki)               (Non-fiktif & Walk-in)
  • Recipe & BOM                 • Material Shortage Recs.       • Order Management
  • Material Calculator          • Purchase Request (PR)         • Reviews & Ratings
  • Production Planning          • Purchase Order (PO)           • Complaint Handling
  • Inventory (Raw & FG)         • Goods Receipt (Partial)       • Voucher & Promotions
  • Consignment Kantin FEB                                       • Site Contact & Info
  • Direct Online Sales
  • Financial Management
```

### 1. Modul ERP (Enterprise Resource Planning)
*   **Dashboard Overview (`/admin`)**: Visualisasi KPI (Revenue, Net Profit, Orders, Low Stock Alert), grafik tren keuangan dengan Recharts, dan jadwal produksi aktif.
*   **Product Management (`/admin/products`)**: Pengelolaan varian, deskripsi, status ketersediaan, dan harga jual dinamis.
*   **Recipe & BOM (`/admin/recipes`)**: Komposisi bahan baku per batch produksi beserta konversi satuan (kg, gram, pcs).
*   **Production Planning & Automatic Calculator (`/admin/production`)**:
    $$\text{Total Required} = \text{Recipe Quantity} \times \text{Batch Multiplier}$$
    $$\text{Purchase Quantity} = \max(0, \text{Total Required} - \text{Available Stock})$$
    Tombol satu-klik untuk membuat *Purchase Request* dari kekurangan bahan.
*   **Inventory Management (`/admin/inventory`)**: Pemantauan persediaan Bahan Baku (*Raw Materials*) dan Produk Jadi (*Finished Goods*), opname, stok masuk/keluar, dan audit log mutasi.
*   **Consignment Sales Kantin FEB (`/admin/consignment`)**:
    *   Alur: Prepared $\rightarrow$ Deposited $\rightarrow$ Report Sold/Remaining $\rightarrow$ Settle Net Payment.
    *   Kalkulasi otomatis komisi kantin dan pengembalian sisa produk tanpa reduksi stok ganda.
*   **Financial Management (`/admin/finance`)**: Rekonsiliasi kas riil, pengakuan pendapatan penjualan langsung & konsinyasi, pencatatan beban bahan/operasional, serta ekspor laporan CSV.

### 2. Modul SCM (Supply Chain Management)
*   **Supplier Management (`/admin/suppliers`)**: Database pemasok bahan, kontak, alamat, dan histori transaksi.
*   **Procurement Planning (`/admin/procurement`)**: Manajemen alur PO (*Draft* $\rightarrow$ *Requested* $\rightarrow$ *Ordered* $\rightarrow$ *Received*).
*   **Penerimaan Barang (*Goods Receipt*)**: Mendukung penerimaan parsial yang secara atomik mengupdate stok bahan baku dan mencatat biaya pembelian ke modul keuangan.

### 3. Modul CRM & Customer Storefront
*   **Customer Database (`/admin/customers`)**: Database riwayat belanja pelanggan terdaftar. Transaksi kantin secara tegas dikategorikan sebagai *Anonymous / Walk-in Customer*.
*   **Feedback & Complaints (`/admin/feedback`)**: Pelacakan keluhan (*New*, *In Review*, *Responded*, *Resolved*) dan ulasan rating bintang dari konsumen.
*   **Promotions (`/admin/promotions`)**: Kupon diskon persentase/nominal dan syarat minimum belanja.
*   **Customer Website**:
    *   **Landing Page (`/`)**: Estetika bakery hangat (*Warm Chocolate & Cream*).
    *   **Katalog Menu (`/catalog`) & Detail Produk (`/products/[id]`)**: Filter kategori brownies/cookies dan review pelanggan.
    *   **Keranjang Belanja (`/cart`) & Checkout (`/checkout`)**: Pilihan Pickup / Delivery, input voucher promo, dan instruksi transfer bank manual.
    *   **Portal Pelanggan (`/account`)**: Tracking live status pesanan (Pending, Confirmed, Processing, Ready, Completed).
    *   **Kontak & Komplain (`/contact`)**: Link WhatsApp wa.me resmi, Instagram, dan formulir pengaduan.

---

## 🎨 Design System

| Peran | Warna | Kode HEX | Penggunaan |
|---|---|---|---|
| **Primary** | Dark Chocolate | `#4A2C24` | Navbar, Heading, Tombol Utama |
| **Secondary** | Cocoa Brown | `#795548` | Border, Ikon, Teks Pendukung |
| **Background** | Warm Cream | `#F8F3E9` | Latar Belakang Aplikasi |
| **Card / Surface** | Soft Beige | `#E9DDCC` | Kontainer Kartu, Sub-elemen |
| **Accent** | Caramel | `#C58B52` | Badge, Rating, Tombol Aksi |
| **Text** | Charcoal | `#292524` | Teks Utama (Keterbacaan tinggi) |

*   **Tipografi:** `Playfair Display` (Heading & Brand Elements) dan `Inter` (Body & Data Tables).

---

## 🚀 Panduan Instalasi & Menjalankan Lokal

### 1. Prasyarat
*   **Node.js**: Versi LTS (v18, v20, atau v22+)
*   **Git**
*   Database **Neon Postgres** (Free Tier mendukung penuh sistem ini). Supabase bersifat opsional dan hanya dipakai bila login pelanggan diaktifkan.

### 2. Kloning Repositori
```bash
git clone https://github.com/keysihaja/nomibites.git
cd nomibites
```

### 3. Instalasi Dependensi
```bash
npm install
```

### 4. Konfigurasi Environment Variables
Salin berkas `.env.example` menjadi `.env.local`:
```bash
cp .env.example .env.local
```
Isi connection string Neon dari *Dashboard Neon > Connection Details*:
```env
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```
Login pelanggan bersifat opsional. Biarkan `NEXT_PUBLIC_SUPABASE_URL` dan
`NEXT_PUBLIC_SUPABASE_ANON_KEY` kosong untuk mengaktifkan checkout tanpa akun
(tamu). Bila keduanya diisi, `/checkout` dan `/account` mewajibkan login.

### 5. Eksekusi Skema Database (Neon Postgres)
Jalankan berkas migrasi SQL secara berurutan di **Neon SQL Editor**:
1. `supabase/migrations/0001_core_schema.sql` (Skema tabel, relasi, tipe ENUM)
2. `supabase/migrations/0002_business_functions.sql` (Fungsi transaksi atomik & pencegahan duplikasi)
3. `supabase/migrations/0003_rls.sql` (Row Level Security & proteksi hak akses)
4. `supabase/migrations/0004_seed.sql` (Kategori dan data awal Nomibites)

Setelah skema dibuat, sinkronkan menu satuan dan pengaturan toko:
```bash
node scripts/seed-menu.mjs
```

### 6. Menjalankan Server Development
```bash
npm run dev
```
Buka browser di [http://localhost:3000](http://localhost:3000).

---

## 🔒 Hak Akses Pengguna

1. **Role Admin / Owner (`/admin`)**:
   *   Mengakses seluruh dasbor, inventori, resep, kalkulator bahan, keuangan, konsinyasi, pengadaan, dan CRM.
   *   Untuk menjadikan akun sebagai admin, ubah kolom `role` di tabel `public.profiles` menjadi `'admin'`.
2. **Role Customer (`/account`, `/checkout`, `/catalog`)**:
   *   Dapat melihat katalog, menambah keranjang, checkout, melihat riwayat pesanan sendiri, dan mengirim komplain/ulasan.
   *   Dibatasi oleh Row Level Security (RLS) sehingga tidak dapat mengakses data internal bisnis atau data pelanggan lain.

---

## 📄 Lisensi
Dibuat untuk kebutuhan operasional **Nomibites** © 2026.
