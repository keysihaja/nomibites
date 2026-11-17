---
marp: true
theme: gaia
_class: lead
paginate: true
backgroundColor: #0f1419
color: #f8f4eb
style: |
  section {
    font-family: 'Georgia', 'Playfair Display', serif;
    background-color: #0f1419;
    color: #f8f4eb;
    border: 2px solid #b48e3c;
    padding: 40px;
  }
  h1, h2, h3 {
    color: #f3e5ab;
    font-family: 'Georgia', serif;
    letter-spacing: 1px;
  }
  h1 { border-bottom: 2px solid #d4af37; padding-bottom: 8px; }
  table {
    font-size: 13px;
    border-collapse: collapse;
    width: 100%;
    margin-top: 15px;
    background-color: #1a212a;
    color: #f8f4eb;
  }
  th {
    background-color: #281e0f;
    color: #d4af37;
    border: 1px solid #b48e3c;
    padding: 6px 10px;
  }
  td {
    border: 1px solid #3a3224;
    padding: 5px 8px;
  }
  .gold { color: #d4af37; }
  .badge {
    background: #281e0f;
    border: 1px solid #d4af37;
    color: #f3e5ab;
    padding: 3px 10px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: bold;
    display: inline-block;
  }
---

<!-- 
=============================================================================
SLIDE 1: COVER SLIDE (ART DECO GRAND TITLE)
=============================================================================
-->

<div align="center">

```
  ╔════════════════════════════════════════════════════════════════════════════════╗
  ║    ⚜  ◆  ⚜   A R T   D E C O   E X E C U T I V E   D E C K   ⚜  ◆  ⚜       ║
  ╚════════════════════════════════════════════════════════════════════════════════╝
```

<span class="badge">KAJIAN STRATEGIS SISTEM KASIR DIGITAL INDONESIA</span>

# ANALISIS 10 MARKET LEADER POS DI INDONESIA
### *Komparasi Komprehensif Berdasarkan 10 Sumber Industri: Mana yang Terbaik dan Mengapa?*

<br>

**Disusun Oleh:**  
### **KASIH RHAFA CAROLINE**  
**NIM: 12010225130059**  
*Mata Kuliah: Sistem Informasi Manajemen & Enterprise Systems*  
**17 November 2026**

```
  ═════════════════════════════════  ◆  ═════════════════════════════════
```

</div>

---

<!-- 
=============================================================================
SLIDE 2: LANDASAN RISET & METODOLOGI 10 SUMBER
=============================================================================
-->

## ⚜ SLIDE 2 — LANDASAN 10 SUMBER RISET & METODOLOGI

> Evaluasi ini didasarkan pada sintesis data sekunder, studi kelayakan software, dan laporan riset pasar independen terkemuka di Indonesia:

<div style="display: flex; gap: 20px;">
<div style="flex: 1; background: #1a212a; padding: 15px; border: 1px solid #b48e3c; border-radius: 6px;">

### 📚 Pilar Riset Pasar & FinTech
* **1. Ken Research (2024–2025):** Peta penetrasi pasar & proyeksi volume transaksi SaaS POS Indonesia ke 2028.
* **2. Tech in Asia Indonesia:** Analisis ekosistem GoTo Financial & konsolidasi Moka POS di segmen F&B perkotaan.
* **3. DailySocial Fintech Report:** Studi pertumbuhan pesat platform All-in-One Majoo di kota tier-2 dan tier-3.
* **4. HitPay Business Research:** Komparasi Total Cost of Ownership (TCO) dan biaya integrasi gateway pembayaran.
* **5. FounderPlus SaaS Review:** Uji benchmark fitur *table management*, split bill, dan kecepatan sinkronisasi cloud.

</div>
<div style="flex: 1; background: #1a212a; padding: 15px; border: 1px solid #b48e3c; border-radius: 6px;">

### 🏢 Pilar Operasional & Akuntansi
* **6. ESB Hospitality Whitepaper:** Ketelitian HPP resep dan kontrol *Kitchen Display System (KDS)* enterprise.
* **7. Jubelio Omnichannel Report:** Tantangan sinkronisasi stok riil antara toko fisik vs multi-marketplace.
* **8. Mekari Insight / Jurnal ID:** Standar auto-posting jurnal transaksi kasir ke neraca pembukuan UMKM.
* **9. Bank Indonesia Digital Payment:** Efisiensi pemrosesan transaksi QRIS nasional pada merchant UMKM.
* **10. App Reviews Sentiment (2026):** Analisis reliabilitas uptime, kestabilan offline mode, dan SLA support.

</div>
</div>

---

<!-- 
=============================================================================
SLIDE 3: MATRIKS KOMPARASI 10 MARKET LEADER POS
=============================================================================
-->

## ⚜ SLIDE 3 — MATRIKS KOMPARASI 10 MARKET LEADER POS

| No | Software POS | Pengembang | Target Segmen | Fitur Kunci Unggulan | Mode Offline | FinTech / Pembayaran | Estimasi Biaya |
|:--:|---|---|---|---|:---:|---|---|
| **1** | **Moka POS** | GoTo Financial | F&B, Kafe, Ritel Modern | Ekosistem GoTo (GoFood/GoPay), CRM, UI intuitif | ⚠️ Terbatas | GoPay, QRIS, Kartu EDC | Rp 299k / bln |
| **2** | **Majoo** | PT Majoo Teknologi | UMKM Multi-sektor | *All-in-one*: Kasir + HRIS + Akuntansi + Toko Web | ✅ Ya | QRIS, E-Wallet, Paylater | Rp 149k - 249k |
| **3** | **ESB** | PT Esensi Solusi Buana | Enterprise Resto / Chain | KDS Kitchen Display, HPP & Resep presisi, SC | ✅ Ya | QRIS, EDC, Payment Gateway | Custom / Tiered |
| **4** | **iSeller** | PT Intersoft Solutions | Omnichannel Retail & F&B | Sync stok Shopee, Tokopedia, Web & Toko Fisik | ⚠️ Parsial | All Digital Wallets & Card | Rp 200k - 500k |
| **5** | **Pawoon** | PT Pawoon Pos Indo | F&B, Kafe, Franchise | *Table management*, antrean meja, multi-outlet | ✅ Ya | QRIS, GoPay, OVO, ShopeePay | Rp 199k - 299k |
| **6** | **Olsera** | PT Olsera Pratama | Ritel Kelontong, F&B | Mode *offline-first* terkuat, web builder instan | ✅ Sangat Kuat | QRIS, Bank, E-Wallets | Rp 98k - 199k |
| **7** | **Qasir** | PT Solusi Tekno Niaga | Usaha Mikro, Warung | Paket *freemium*, kasbon digital, cetak struk BT | ✅ Ya | QRIS Nasional, Tunai, Kasbon | Gratis / Rp 30k |
| **8** | **DealPOS** | PT Dealpos Solusi | Ritel Grosir / Multi-SKU | Menangani 100.000+ SKU, grosir vs eceran | ⚠️ Cloud | Transfer, QRIS, EDC Bank | Rp 250k - 400k |
| **9** | **Accurate POS** | PT Cipta Piranti Sejahtera | Ritel Tertib Pembukuan | Auto-posting jurnal ke neraca Accurate Online | ✅ Ya | QRIS & Tunai terintegrasi | ~Rp 100k add-on |
| **10**| **Kasir Pintar** | PT Kasir Pintar Inter | Warung & Usaha Mandiri | Scan barcode via kamera HP, ringan, praktis | ✅ Ya | QRIS, Wallets, Tunai | Gratis - Rp 55k |

---

<!-- 
=============================================================================
SLIDE 4: DEEP DIVE PEMENANG #1 — MAJOO (ALL-IN-ONE)
=============================================================================
-->

## ⚜ SLIDE 4 — EVALUASI PEMENANG: MAJOO (ALL-IN-ONE)

### 🏆 Pemenang Terbaik: Kategori "All-in-One Business SaaS UMKM" (Skor: 9.4 / 10)

<div style="display: flex; gap: 20px;">
<div style="flex: 1; background: #1a212a; padding: 18px; border: 1.5px solid #d4af37; border-radius: 6px;">

#### ⚜ Keunggulan Strategis Majoo:
1. **Solusi Bisnis Paling Menyeluruh (*All-in-One*):**  
   Tidak sekadar mencatat penjualan, Majoo mengintegrasikan kasir, **akuntansi terstandar IAI**, manajemen absensi & slip gaji karyawan (**HRIS**), serta pembuatan toko online mandiri dalam satu platform.
2. **Nilai Investasi Tertinggi (*Best Value for Money*):**  
   Dengan biaya Rp 149k – Rp 249k/bulan, pelaku usaha menghemat biaya pembelian software akuntansi dan absensi terpisah yang biasanya mencapai Rp 500k+/bulan.
3. **Manajemen Bahan Baku & Resep:**  
   Pengurangan bahan baku otomatis saat produk terjual sangat cocok untuk bakery dan kuliner.

</div>
<div style="flex: 1; background: #1a212a; padding: 18px; border: 1px solid #b48e3c; border-radius: 6px;">

#### 📊 Rincian Skor Evaluasi 5 Dimensi:
* **Kelengkapan Fitur:** <span class="gold">9.8 / 10</span> *(Paling lengkap di kelasnya)*
* **Value for Money / ROI:** <span class="gold">9.6 / 10</span> *(Fitur premium harga terjangkau)*
* **Kecepatan & Kestabilan Kasir:** <span class="gold">9.0 / 10</span> *(Responsif & mendukung multi-cabang)*
* **Kemudahan UI/UX:** <span class="gold">9.2 / 10</span> *(Sangat ramah pengguna lokal Indonesia)*
* **Integrasi FinTech:** <span class="gold">9.4 / 10</span> *(QRIS instan, e-wallet & majoo Capital)*

> *"Majoo adalah pilihan paling rasional bagi pemilik usaha bertumbuh yang membutuhkan keteraturan operasional dan pembukuan tanpa biaya mahal."*

</div>
</div>

---

<!-- 
=============================================================================
SLIDE 5: DEEP DIVE PEMENANG #2 — MOKA POS & ESB (F&B / ENTERPRISE)
=============================================================================
-->

## ⚜ SLIDE 5 — PEMENANG OPERASIONAL F&B: MOKA POS & ESB

### ☕ Moka POS — Gold Standard Kafe & F&B Modern (Skor: 9.3 / 10)
* **User Experience & Kestabilan Kasir Terbaik:** Desain UI paling intuitif dan bersih. Kasir baru dapat mengoperasikan sistem dalam waktu 10 menit tanpa pelatihan rumit.
* **Kekuatan Ekosistem GoTo:** Integrasi *native* langsung dengan pesanan GoFood, pembayaran GoPay, dan hardware EDC GoTo.
* **Loyalty Program (CRM):** Sistem pelacakan pelanggan setia, promo poin, dan diskon berbasis data histori pelanggan.
* **Kelemahan:** Biaya langganan relatif tinggi (Rp 299k/bulan/outlet) dan ketergantungan koneksi cloud yang cukup tinggi.

---

### 🍽️ ESB (Eatsmith Bot) — Pemimpin Enterprise Restoran & Waralaba
* **Kitchen Display System (KDS):** Manajemen antrean pesanan dapur *real-time* untuk restoran dengan volume tinggi.
* **Ketelitian HPP & Bahan Baku Presisi:** Manajemen gramatur resep tingkat lanjut untuk meminimalkan *waste*.
* **Supply Chain Terpusat:** Integrasi dari *central kitchen* ke puluhan cabang *franchise* secara otomatis.
* **Kelemahan:** Setup sistem kompleks dan biaya investasi tinggi; kurang cocok untuk skala UMKM pemula.

---

<!-- 
=============================================================================
SLIDE 6: KASUS STUDI BAKERY BITES NUMI & REKOMENDASI STRATEGIS
=============================================================================
-->

## ⚜ SLIDE 6 — STUDI KASUS BAKERY BITES NUMI & KESIMPULAN

### 🍰 Mengapa Bakery Bites Numi Membutuhkan Sistem Kustom "Nomibites"?

```
  ┌──────────────────────────────┐       ┌──────────────────────────────┐       ┌──────────────────────────────┐
  │   KONSINYASI KANTIN FEB      │       │     AUTOMATIC CALCULATOR     │       │    ATOMIC STOCK MOVEMENT     │
  │ POS pasar tidak punya fitur  │  ──►  │ Otomatisasi kalkulasi bahan  │  ──►  │ Mencegah pengurangan stok    │
  │ titip -> jual -> komisi kantin│       │ batch (2 loyang) vs stok riil│       │ ganda & kebocoran keuangan   │
  └──────────────────────────────┘       └──────────────────────────────┘       └──────────────────────────────┘
```

1. **Kelemahan POS Publik pada Konsinyasi Kampus:**  
   Aplikasi kasir umum (Moka/Majoo/Qasir) berasumsi seluruh penjualan terjadi di kasir toko fisik. Mereka **tidak memiliki alur konsinyasi otomatis**: mencatat barang dititipkan di Kantin FEB $\rightarrow$ merekam produk terjual $\rightarrow$ retur sisa produk $\rightarrow$ pemotongan komisi kantin $\rightarrow$ *net settlement*.
2. **Kalkulator Pengadaan Bahan Baku Otomatis (*SCM Integration*):**  
   Nomibites mengotomatisasi penghitungan bahan berdasarkan kapasitas oven (2 loyang brownies) dan menghasilkan *Purchase Request* ke pemasok (Toko Sri Rejeki Banyumanik) hanya untuk bahan yang kurang.
3. **Kesimpulan:**  
   Untuk bisnis dengan model operasional spesifik seperti Bites Numi, **membangun platform mandiri (Nomibites)** adalah keputusan terbaik karena 100% selaras dengan alur kerja nyata tanpa batasan fitur aplikasi generik.

---

<div align="center">

```
  ╔════════════════════════════════════════════════════════════════════════════════╗
  ║                 ⚜  SEKIAN & TERIMA KASIH — TERIMA KASIH  ⚜                  ║
  ║                   Kasih Rhafa Caroline | NIM: 12010225130059                   ║
  ╚════════════════════════════════════════════════════════════════════════════════╝
```

*Berkas presentasi format PPTX juga tersedia di:*  
`17 november/Kasih Rhafa Caroline_12010225130059.pptx`

</div>
