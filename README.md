# Projek — Project Pertama Kuliah (PT Trinova Digitama)

> **Keterangan:** **Project Pertama Kuliah** — Portofolio pengembangan ekosistem web **PT Trinova Digitama** (`trinovadigitama.my.id`) dan **Trinova Fintech** (`fintech.trinovadigitama.my.id`), beserta proyek awal **Kasir Sederhana**.

Repository utama: **`https://github.com/diesz07/Projek`** (branch `main`). Seluruh source code asli dari kedua domain produksi di hosting DomaiNesia telah dibersihkan dari file rahasia/kredensial dan disusun rapi dalam repository ini.

---

## Struktur Repository
```text
Projek/
├── README.md                  # Dokumentasi utama (Project Pertama Kuliah)
├── .gitignore                 # Aturan pengecualian file rahasia & cache
│
├── trinova-company-web/       # PT Trinova Digitama (https://trinovadigitama.my.id)
│   ├── README.md
│   ├── frontend/              # Build statis Next.js + aset kustom (/home/trinovad/public_html)
│   └── backend/               # Laravel 13 + Sanctum REST API (/home/trinovad/trinova-api)
│
├── trinova-fintech/           # Trinova Fintech (https://fintech.trinovadigitama.my.id)
│   ├── README.md
│   ├── .htaccess
│   ├── wp-config-sample.php
│   └── wp-content/            # Font lokal (Lora & Plus Jakarta Sans) & aset media uploads
│
├── index.html                 # Proyek awal: Kasir Sederhana (tetap dipertahankan)
├── script.js
└── style.css
```

---

## Daftar Proyek Produksi

| Proyek | Folder | Domain Live | Stack Produksi (DomaiNesia) |
|--------|--------|-------------|-----------------------------|
| **PT Trinova Digitama** | `trinova-company-web/` | [https://trinovadigitama.my.id](https://trinovadigitama.my.id) | Next.js Static Export (`frontend/`) + Laravel 13 API (`backend/`) |
| **Trinova Fintech** | `trinova-fintech/` | [https://fintech.trinovadigitama.my.id](https://fintech.trinovadigitama.my.id) | WordPress + WooCommerce + Kadence Theme (`wp-content/`) |

## Cadangan Otomatis di Vercel (Failover jika DomaiNesia Mati)
Repository ini terhubung otomatis ke proyek Vercel **`projek`** (`https://projek-indol-eta.vercel.app`):
- **Frontend (`vercel.json`)**: langsung menayangkan `trinova-company-web/frontend/` beserta routing `/dashboard`.
- **Backend API & Penyimpanan Data (`api/handler.mjs`)**: Vercel Function (Node.js) yang kompatibel penuh dengan endpoint `/api/health`, `/api/setup`, `/api/login`, `/api/logout`, `/api/user`, `/api/workspace`, `/api/contact`, dan `/api/contact-messages`, tersimpan persisten di **Vercel Blob Private Store (`trinova-data`, region `sin1`)**.
- **Aktivasi Admin Cadangan di Vercel**: tambahkan variabel `TRINOVA_SETUP_KEY` di **Vercel Dashboard → Project `projek` → Settings → Environment Variables**, lalu redeploy sebelum membuka `/dashboard` pertama kali di Vercel.
- **Catatan `trinova-fintech` (WordPress)**: WordPress + WooCommerce membutuhkan PHP & MySQL sehingga tidak berjalan di Vercel; siapkan backup database MySQL & hosting PHP/VPS terpisah bila diperlukan.

> **Catatan Keamanan:** File sensitif server produksi (`.env`, `database.sqlite`, `wp-config.php`, `wc-logs/`, `error_log`) serta dependensi/tema upstream standar (`vendor/`, `node_modules/`, tema/plugin WordPress.org) sengaja tidak dimasukkan agar repository publik tetap aman dan ringan.

---

## Kasir Sederhana (Proyek Awal di Root Repository)

Website pertama saya: aplikasi kasir dan stok barang untuk UMKM (proyek PT Trinova Digitama).

### Fitur
- Tambah barang
- Jual barang (stok berkurang)
- Total penjualan

### Cara menjalankan
Buka `index.html` di browser.

### Teknologi
HTML, CSS, JavaScript. Data tersimpan di browser (`localStorage`).
