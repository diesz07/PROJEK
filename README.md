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

## Cadangan Ganda Otomatis: Vercel & Cloudflare Workers (Failover jika DomaiNesia Mati)

Kedua situs utama kini memiliki **cadangan aktif di dua cloud gratis sekaligus (Vercel + Cloudflare Workers)** sehingga tetap hidup penuh meskipun domain/hosting DomaiNesia berakhir:

| Layanan | Produksi (DomaiNesia) | Cadangan Vercel | Cadangan Cloudflare Workers |
|---------|-----------------------|-----------------|-----------------------------|
| **PT Trinova Digitama** | `https://trinovadigitama.my.id` | [https://projek-indol-eta.vercel.app](https://projek-indol-eta.vercel.app) | [https://trinova-digitama.bahdi-isyahdhuri25.workers.dev](https://trinova-digitama.bahdi-isyahdhuri25.workers.dev) |
| **Trinova Fintech** | `https://fintech.trinovadigitama.my.id` | [https://trinova-fintech.vercel.app](https://trinova-fintech.vercel.app) | [https://trinova-fintech.bahdi-isyahdhuri25.workers.dev](https://trinova-fintech.bahdi-isyahdhuri25.workers.dev) |

### Rincian Arsitektur Failover
- **PT Trinova Digitama**:
  - **Vercel (`projek`)**: `vercel.json` menayangkan `trinova-company-web/frontend/` + API `api/handler.mjs` (Vercel Blob Private Store `trinova-data`, region `sin1`).
  - **Cloudflare Workers (`trinova-digitama`)**: `cloudflare/company-worker.mjs` menayangkan aset statis + API kompatibel penuh dengan penyimpanan **Cloudflare Workers KV (`trinova-data`)** & edge cache.
  - **Tautan Pintar ke Fintech**: Saat dibuka di domain `*.vercel.app` atau `*.workers.dev`, kartu **Trinova Fintech** otomatis mengarah ke situs Fintech di platform cadangan yang sama.
  - **Aktivasi Admin `/dashboard`**: Tambahkan secret `TRINOVA_SETUP_KEY` di Vercel Project `projek` dan/atau Cloudflare Worker `trinova-digitama` sebelum inisialisasi admin pertama kali.
- **Trinova Fintech (`trinova-fintech/web/`)**:
  - Versi mandiri (*standalone*) berbasis HTML/CSS/JS + aset asli (`Lora`, `Plus Jakarta Sans`, logo & sampul paket) tanpa ketergantungan PHP/MySQL, lengkap dengan katalog `/shop`, detail `/product/*`, `/cart`, `/checkout`, dan `/my-account`.
  - **Vercel (`trinova-fintech`)**: terhubung otomatis ke repo ini (`rootDirectory: trinova-fintech/web`), API `/api/plans` & `/api/orders` tersimpan di **Vercel Blob Private Store (`trinova-fintech-data`, region `sin1`)**.
  - **Cloudflare Workers (`trinova-fintech`)**: `cloudflare/fintech-worker.mjs` menayangkan seluruh halaman, aset, dan API `/api/plans` & `/api/orders` tersimpan di **Cloudflare Workers KV (`trinova-data`)**.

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
