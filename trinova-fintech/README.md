# Trinova Fintech — Solusi Digital Fintech untuk UMKM

Aset media, font lokal, dan konfigurasi situs produksi **[https://fintech.trinovadigitama.my.id](https://fintech.trinovadigitama.my.id)** yang diekspor bersih dari hosting DomaiNesia (`/home/trinovad/fintech.trinova.my.id`).

## Struktur Folder
- **`wp-content/fonts/`** — Font lokal (`Lora`, `Plus Jakarta Sans`).
- **`wp-content/uploads/`** — Aset gambar dan media visual situs Trinova Fintech (log `wc-logs/` sudah dibersihkan).
- **`.htaccess`** — Konfigurasi Apache rewrite & cache (W3TC + WordPress).
- **`wp-config-sample.php`** — Contoh konfigurasi WordPress (`wp-config.php` asli tidak disertakan demi keamanan kredensial database).

## Tema & Plugin Produksi (WordPress.org)
Tema dan plugin upstream standar tidak di-commit ke Git agar repository tetap ringan dan bersih — cukup instal dari repositori WordPress resmi:
- **Tema Aktif**: `kadence` (v1.6.0.2)
- **Plugin Utama**: `woocommerce`, `midtrans-woocommerce`, `subscriptions-for-woocommerce`, `w3-total-cache`, `jetpack`, `amp`, `google-listings-and-ads`, `klaviyo`, `woocommerce-paypal-payments`, `http2-push-content`, `akismet`

## Cara Restore / Deploy ke Hosting WordPress
1. Instal WordPress, tema **Kadence**, dan plugin yang tercantum di atas pada hosting target.
2. Salin `wp-config-sample.php` menjadi `wp-config.php` lalu isi kredensial database di server (jangan commit ke GitHub).
3. Unggah isi folder `wp-content/fonts/` dan `wp-content/uploads/` ke direktori `wp-content/` instalasi WordPress Anda.
