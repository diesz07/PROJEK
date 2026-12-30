# PT Trinova Digitama — Company Website & API

Source code asli dari website produksi **[https://trinovadigitama.my.id](https://trinovadigitama.my.id)** yang diekspor bersih dari hosting DomaiNesia (`Hosting Nimbus Go - SG`).

## Struktur Folder
- **`frontend/`** — Output statis Next.js (`index.html`, `dashboard/`, `_next/`, `css/home-polish.css`, `js/parallax.js`, `images/`, `.htaccess`, dan jembatan `api/index.php`) dari `/home/trinovad/public_html`.
- **`backend/`** — REST API **Laravel 13 + Sanctum** (`routes/api.php`, `app/`, `config/`, `database/migrations/`, `composer.json`) dari `/home/trinovad/trinova-api`.

## Endpoint API Utama (`backend/routes/api.php`)
- `GET /api/health` — Cek status layanan API
- `GET /api/setup/status` & `POST /api/setup` — Inisialisasi admin pertama (dilindungi `TRINOVA_SETUP_KEY`)
- `POST /api/login`, `POST /api/logout`, `GET /api/user` — Autentikasi Sanctum
- `GET /api/workspace` & `PUT /api/workspace` — Penyimpanan state dashboard
- `POST /api/contact`, `GET /api/contact-messages`, `PATCH /api/contact-messages/{id}/read`, `DELETE /api/contact-messages/{id}` — Formulir kontak & manajemen pesan masuk

## Menjalankan Backend Secara Lokal
1. Masuk ke `backend/` dan salin `.env.example` menjadi `.env`.
2. Jalankan:
   ```bash
   composer install
   php artisan key:generate
   php artisan migrate
   php artisan serve
   ```
3. Jangan pernah commit file `.env`, `vendor/`, atau `database/database.sqlite` ke GitHub.
