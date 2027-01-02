(function () {
  'use strict';

  const CART_KEY = 'trinova_fintech_cart_v1';
  const ORDERS_KEY = 'trinova_fintech_orders_v1';

  const PLANS = [
    {
      id: 18,
      slug: 'trinova-starter-gratis',
      name: 'Trinova Starter (Gratis Bulan ke-1)',
      shortName: 'Trinova Starter',
      tag: 'Gratis Bulan 1',
      featured: false,
      tagline: 'Untuk usaha rintisan yang mulai merapikan kasir.',
      shortDesc:
        'Gratis 1 bulan pertama (1x uji coba pengguna baru) untuk mulai memakai aplikasi kasir dan pencatatan stok dasar; bulan berikutnya lanjut Rp49.000/bulan atau Rp490.000/tahun.',
      fullDesc:
        'Cocok untuk usaha rintisan dan UMKM pemula yang ingin mulai beralih dari catatan manual ke sistem kasir digital dengan uji coba gratis 1 bulan pertama (1x per akun).',
      image: '/assets/images/trinova-cover-starter.jpg',
      features: [
        'Gratis 1 bulan pertama (khusus pengguna baru, 1x klaim per akun)',
        '1 Outlet dan 1 akun kasir',
        'Aplikasi Kasir dasar (hingga 100 transaksi per bulan)',
        'Pencatatan stok barang dasar (hingga 50 produk)',
        'Ringkasan laporan penjualan harian',
        'Kirim struk digital via WhatsApp',
        'Akses melalui HP atau browser laptop',
      ],
      variations: [
        { id: 'starter-trial', label: 'Gratis 1 Bulan (Uji Coba 1x)', price: 0, period: 'bulan ke-1' },
        { id: 'starter-monthly', label: 'Bulanan', price: 49000, period: '/ bulan' },
        { id: 'starter-yearly', label: 'Tahunan (Hemat 2 Bulan)', price: 490000, period: '/ tahun', regularPrice: 588000 },
      ],
    },
    {
      id: 21,
      slug: 'trinova-business-menengah',
      name: 'Trinova Business (Menengah)',
      shortName: 'Trinova Business',
      tag: 'Paling Populer',
      featured: true,
      tagline: 'Kasir, stok, pembukuan, dan laporan lengkap.',
      shortDesc:
        'Paket menengah favorit UMKM berkembang: Aplikasi Kasir & Stok real-time, Sistem Pembukuan Otomatis, dan Dashboard Laporan Penjualan lengkap.',
      fullDesc:
        'Paket paling direkomendasikan untuk UMKM yang sudah aktif bertransaksi setiap hari dan butuh pembukuan rapi tanpa input manual.',
      image: '/assets/images/trinova-cover-business.jpg',
      features: [
        'Hingga 3 Outlet dan 5 akun kasir',
        'Transaksi kasir dan katalog produk tanpa batas (unlimited)',
        'Aplikasi Kasir & Stok Barang real-time + notifikasi stok menipis',
        'Sistem Pembukuan Otomatis (arus kas, pemasukan, pengeluaran, dan laba rugi)',
        'Dashboard Laporan Penjualan harian & analisis produk terlaris',
        'Cetak struk printer thermal Bluetooth & struk digital WhatsApp',
        'Mendukung tunai, QRIS, transfer bank, dan e-wallet',
        'Ekspor laporan PDF dan Excel siap pakai',
        'Dukungan bantuan via WhatsApp di jam kerja',
      ],
      variations: [
        { id: 'business-monthly', label: 'Bulanan', price: 149000, period: '/ bulan' },
        { id: 'business-yearly', label: 'Tahunan (Hemat 2 Bulan)', price: 1490000, period: '/ tahun', regularPrice: 1788000 },
      ],
    },
    {
      id: 24,
      slug: 'trinova-pro-tinggi',
      name: 'Trinova Pro (Tinggi)',
      shortName: 'Trinova Pro',
      tag: 'Multi-Cabang',
      featured: false,
      tagline: 'Kontrol multi-cabang dan laporan konsolidasi.',
      shortDesc:
        'Paket tinggi untuk bisnis berkembang dan multi-cabang dengan laporan konsolidasi, pembukuan lengkap, manajemen peran staf, dan prioritas support.',
      fullDesc:
        'Solusi lengkap untuk bisnis skala menengah hingga multi-outlet yang membutuhkan kontrol operasional menyeluruh dan laporan keuangan mendalam.',
      image: '/assets/images/trinova-cover-pro.jpg',
      features: [
        'Semua fitur Paket Business (Menengah)',
        'Multi-Outlet dan Multi-Kasir tanpa batas',
        'Laporan konsolidasi seluruh cabang & perbandingan performa outlet',
        'Sistem Pembukuan lengkap (laba rugi, arus kas, neraca, piutang & utang supplier)',
        'Manajemen peran dan hak akses staf/manajer per cabang',
        'Analisis margin produk dan tren jam ramai lanjutan',
        'Gratis bantuan setup awal & sesi training tim kasir',
        'Prioritas layanan bantuan teknis cepat (SLA prioritas via WhatsApp)',
      ],
      variations: [
        { id: 'pro-monthly', label: 'Bulanan', price: 349000, period: '/ bulan' },
        { id: 'pro-yearly', label: 'Tahunan (Hemat 2 Bulan)', price: 3490000, period: '/ tahun', regularPrice: 4188000 },
      ],
    },
  ];

  function formatIDR(amount) {
    const n = Number(amount || 0);
    return 'Rp' + n.toLocaleString('id-ID');
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getPortalUrl() {
    const host = window.location.hostname;
    if (host.endsWith('.workers.dev')) {
      return 'https://trinova-digitama.bahdi-isyahdhuri25.workers.dev/';
    }
    if (host.endsWith('.vercel.app')) {
      return 'https://projek-indol-eta.vercel.app/';
    }
    return 'https://trinovadigitama.my.id/';
  }

  function getCart() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    updateCartBadges();
  }

  function addToCart(slug, variationId, qty) {
    const plan = PLANS.find((p) => p.slug === slug);
    if (!plan) return false;
    const variation = plan.variations.find((v) => v.id === variationId) || plan.variations[0];
    const cart = getCart();
    const existing = cart.find((c) => c.slug === plan.slug && c.variationId === variation.id);
    const addQty = Math.max(1, Number(qty || 1));
    if (existing) {
      existing.qty = Math.min(5, existing.qty + addQty);
    } else {
      cart.push({
        slug: plan.slug,
        name: plan.shortName,
        variationId: variation.id,
        variationLabel: variation.label,
        unitPrice: variation.price,
        period: variation.period,
        image: plan.image,
        qty: addQty,
      });
    }
    saveCart(cart);
    return true;
  }

  function removeFromCart(slug, variationId) {
    const cart = getCart().filter((c) => !(c.slug === slug && c.variationId === variationId));
    saveCart(cart);
  }

  function updateQty(slug, variationId, delta) {
    const cart = getCart();
    const target = cart.find((c) => c.slug === slug && c.variationId === variationId);
    if (!target) return;
    target.qty = target.qty + delta;
    if (target.qty <= 0) {
      removeFromCart(slug, variationId);
      return;
    }
    target.qty = Math.min(5, target.qty);
    saveCart(cart);
  }

  function clearCart() {
    saveCart([]);
  }

  function getSavedOrders() {
    try {
      const parsed = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveOrderLocally(order) {
    const list = getSavedOrders().filter((o) => o.ref !== order.ref);
    list.unshift(order);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(list.slice(0, 20)));
  }

  function updateCartBadges() {
    const count = getCart().reduce((sum, item) => sum + Number(item.qty || 0), 0);
    document.querySelectorAll('[data-tf-cart-count]').forEach((el) => {
      el.textContent = count > 0 ? String(count) : '';
      el.hidden = count === 0;
    });
  }

  function initHeader() {
    const toggle = document.getElementById('tf-mobile-toggle');
    const drawer = document.getElementById('tf-mobile-nav');
    if (toggle && drawer) {
      toggle.addEventListener('click', () => {
        const open = drawer.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      drawer.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
          drawer.classList.remove('is-open');
          toggle.setAttribute('aria-expanded', 'false');
        });
      });
    }

    document.querySelectorAll('[data-tf-portal-link]').forEach((a) => {
      a.setAttribute('href', getPortalUrl());
    });

    const badge = document.querySelector('[data-tf-host-badge]');
    if (badge) {
      const host = window.location.hostname;
      if (host.endsWith('.workers.dev')) {
        badge.textContent = 'Cloudflare Edge';
      } else if (host.endsWith('.vercel.app')) {
        badge.textContent = 'Vercel Cloud';
      } else {
        badge.textContent = 'Trinova Fintech';
      }
    }

    updateCartBadges();
  }

  function showToast(msg) {
    let el = document.getElementById('tf-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tf-toast';
      el.className = 'tf-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('is-visible'), 2800);
  }

  function renderShopPage() {
    const root = document.getElementById('tf-shop-root');
    if (!root) return;

    root.innerHTML = PLANS.map((plan) => {
      const optionsHtml = plan.variations
        .map(
          (v, idx) => `
          <label class="tf-var-opt">
            <input type="radio" name="var-${plan.slug}" value="${v.id}" ${idx === 0 ? 'checked' : ''}>
            <span>
              <strong>${escapeHtml(v.label)}</strong>
              <small>${formatIDR(v.price)} ${escapeHtml(v.period)}${v.regularPrice ? ` <s>${formatIDR(v.regularPrice)}</s>` : ''}</small>
            </span>
          </label>`
        )
        .join('');

      const featHtml = plan.features
        .map((f) => `<li><span class="tf-check">&#10003;</span>${escapeHtml(f)}</li>`)
        .join('');

      return `
        <article class="tf-shop-card ${plan.featured ? 'tf-shop-card--featured' : ''}">
          <div class="tf-shop-card-media">
            <img src="${plan.image}" alt="${escapeHtml(plan.name)}" loading="lazy" width="600" height="450">
            <span class="tf-plan-tag">${escapeHtml(plan.tag)}</span>
          </div>
          <div class="tf-shop-card-body">
            <h2><a href="/product/${plan.slug}/">${escapeHtml(plan.shortName)}</a></h2>
            <p class="tf-plan-desc">${escapeHtml(plan.shortDesc)}</p>
            <div class="tf-var-group">${optionsHtml}</div>
            <ul class="tf-plan-list">${featHtml}</ul>
            <div class="tf-shop-actions">
              <button type="button" class="tf-btn ${plan.featured ? 'tf-btn--ink' : 'tf-btn--brass'} tf-btn--full" data-add-plan="${plan.slug}">
                Tambah ke Keranjang
              </button>
              <a class="tf-btn tf-btn--outline tf-btn--full" href="/product/${plan.slug}/">Lihat Detail</a>
            </div>
          </div>
        </article>`;
    }).join('');

    root.querySelectorAll('[data-add-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slug = btn.getAttribute('data-add-plan');
        const checked = root.querySelector(`input[name="var-${slug}"]:checked`);
        const variationId = checked ? checked.value : undefined;
        addToCart(slug, variationId, 1);
        showToast('Paket ditambahkan ke keranjang.');
      });
    });
  }

  function renderProductPage() {
    const root = document.getElementById('tf-product-root');
    if (!root) return;

    const pathMatch = window.location.pathname.match(/\/product\/([^/]+)/);
    const params = new URLSearchParams(window.location.search);
    const slug = (pathMatch && pathMatch[1]) || params.get('slug') || 'trinova-business-menengah';
    const plan = PLANS.find((p) => p.slug === slug) || PLANS[1];
    document.title = `${plan.name} — Trinova Fintech`;

    let selectedVar = plan.variations[0];

    function paint() {
      const varButtons = plan.variations
        .map(
          (v) => `
          <button type="button" class="tf-var-pill ${v.id === selectedVar.id ? 'is-active' : ''}" data-var-id="${v.id}">
            <strong>${escapeHtml(v.label)}</strong>
            <span>${formatIDR(v.price)} ${escapeHtml(v.period)}</span>
          </button>`
        )
        .join('');

      const featHtml = plan.features
        .map((f) => `<li><span class="tf-check">&#10003;</span>${escapeHtml(f)}</li>`)
        .join('');

      root.innerHTML = `
        <div class="tf-product-layout">
          <div class="tf-product-media">
            <img src="${plan.image}" alt="${escapeHtml(plan.name)}" width="600" height="450">
            <div class="tf-product-badges">
              <span>Aktivasi Digital (0 Ongkir)</span>
              <span>HP, iPad &amp; Laptop</span>
            </div>
          </div>
          <div class="tf-product-summary">
            <span class="tf-plan-tag">${escapeHtml(plan.tag)}</span>
            <h1>${escapeHtml(plan.name)}</h1>
            <p class="tf-product-lead">${escapeHtml(plan.fullDesc)}</p>
            <div class="tf-product-price-box">
              ${selectedVar.regularPrice ? `<span class="tf-price-strike">${formatIDR(selectedVar.regularPrice)}</span>` : ''}
              <span class="tf-price-val">${formatIDR(selectedVar.price)}</span>
              <span class="tf-price-per">${escapeHtml(selectedVar.period)}</span>
            </div>
            <div class="tf-product-var-label">Pilih Periode Langganan</div>
            <div class="tf-var-pills">${varButtons}</div>
            <div class="tf-product-cta-row">
              <button type="button" class="tf-btn tf-btn--brass" id="tf-prod-buy-now">Lanjut ke Pembayaran</button>
              <button type="button" class="tf-btn tf-btn--outline" id="tf-prod-add-cart">Tambah ke Keranjang</button>
            </div>
            <div class="tf-product-features">
              <h3>Fitur yang Didapatkan</h3>
              <ul class="tf-plan-list">${featHtml}</ul>
            </div>
          </div>
        </div>`;

      root.querySelectorAll('[data-var-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-var-id');
          selectedVar = plan.variations.find((v) => v.id === id) || plan.variations[0];
          paint();
        });
      });

      root.querySelector('#tf-prod-add-cart').addEventListener('click', () => {
        addToCart(plan.slug, selectedVar.id, 1);
        showToast(`${plan.shortName} (${selectedVar.label}) masuk keranjang.`);
      });

      root.querySelector('#tf-prod-buy-now').addEventListener('click', () => {
        addToCart(plan.slug, selectedVar.id, 1);
        window.location.href = '/checkout/';
      });
    }

    paint();
  }

  function renderCartPage() {
    const root = document.getElementById('tf-cart-root');
    if (!root) return;

    function paint() {
      const cart = getCart();
      if (cart.length === 0) {
        root.innerHTML = `
          <div class="tf-empty-box">
            <h2>Keranjang Anda masih kosong</h2>
            <p>Pilih paket langganan Trinova Fintech terlebih dahulu (tersedia Starter gratis bulan pertama).</p>
            <a class="tf-btn tf-btn--brass" href="/shop/">Lihat Paket Langganan</a>
          </div>`;
        return;
      }

      const total = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
      const rows = cart
        .map(
          (item) => `
          <div class="tf-cart-row">
            <img src="${escapeHtml(item.image || '/assets/images/icon-trinova-fintech.png')}" alt="${escapeHtml(item.name)}" width="84" height="63">
            <div class="tf-cart-info">
              <a href="/product/${escapeHtml(item.slug)}/"><strong>${escapeHtml(item.name)}</strong></a>
              <span class="tf-cart-sub">${escapeHtml(item.variationLabel)} &middot; ${formatIDR(item.unitPrice)} ${escapeHtml(item.period || '')}</span>
            </div>
            <div class="tf-cart-qty">
              <button type="button" data-qty="-1" data-slug="${escapeHtml(item.slug)}" data-var="${escapeHtml(item.variationId)}" aria-label="Kurangi">&minus;</button>
              <span>${item.qty}</span>
              <button type="button" data-qty="1" data-slug="${escapeHtml(item.slug)}" data-var="${escapeHtml(item.variationId)}" aria-label="Tambah">+</button>
            </div>
            <div class="tf-cart-line-total">${formatIDR(item.unitPrice * item.qty)}</div>
            <button type="button" class="tf-cart-remove" data-rm="${escapeHtml(item.slug)}" data-var="${escapeHtml(item.variationId)}" aria-label="Hapus">&times;</button>
          </div>`
        )
        .join('');

      root.innerHTML = `
        <div class="tf-cart-grid">
          <div class="tf-card-surface">
            <div class="tf-cart-list">${rows}</div>
          </div>
          <aside class="tf-card-surface tf-summary-card">
            <h3>Ringkasan Keranjang</h3>
            <div class="tf-summary-line"><span>Pengiriman</span><strong>Digital (Rp0)</strong></div>
            <div class="tf-summary-line tf-summary-total"><span>Total</span><strong>${formatIDR(total)}</strong></div>
            <a class="tf-btn tf-btn--brass tf-btn--full" href="/checkout/">Lanjut ke Pembayaran</a>
            <a class="tf-btn tf-btn--outline tf-btn--full" href="/shop/" style="margin-top:10px;">Tambah Paket Lain</a>
          </aside>
        </div>`;

      root.querySelectorAll('[data-qty]').forEach((btn) => {
        btn.addEventListener('click', () => {
          updateQty(btn.getAttribute('data-slug'), btn.getAttribute('data-var'), Number(btn.getAttribute('data-qty')));
          paint();
        });
      });

      root.querySelectorAll('[data-rm]').forEach((btn) => {
        btn.addEventListener('click', () => {
          removeFromCart(btn.getAttribute('data-rm'), btn.getAttribute('data-var'));
          paint();
        });
      });
    }

    paint();
  }

  function renderCheckoutPage() {
    const root = document.getElementById('tf-checkout-root');
    if (!root) return;

    let cart = getCart();
    if (cart.length === 0) {
      root.innerHTML = `
        <div class="tf-empty-box">
          <h2>Belum ada paket yang dipilih</h2>
          <p>Pilih salah satu paket langganan terlebih dahulu sebelum melakukan pembayaran atau aktivasi uji coba gratis.</p>
          <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
            <a class="tf-btn tf-btn--brass" href="/shop/">Pilih Paket</a>
            <button type="button" class="tf-btn tf-btn--outline" id="tf-quick-starter">Coba Starter Gratis 1 Bulan</button>
          </div>
        </div>`;
      const qs = root.querySelector('#tf-quick-starter');
      if (qs) {
        qs.addEventListener('click', () => {
          addToCart('trinova-starter-gratis', 'starter-trial', 1);
          renderCheckoutPage();
        });
      }
      return;
    }

    const total = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
    const itemsHtml = cart
      .map(
        (item) => `
        <div class="tf-summary-line">
          <span>${escapeHtml(item.name)} (${escapeHtml(item.variationLabel)}) &times; ${item.qty}</span>
          <strong>${formatIDR(item.unitPrice * item.qty)}</strong>
        </div>`
      )
      .join('');

    const paymentSection =
      total === 0
        ? `<div class="tf-pay-note"><strong>Uji Coba Gratis Rp0:</strong> Tidak perlu transfer. Isi data usaha di bawah untuk langsung mendaftarkan aktivasi gratis bulan pertama.</div>
           <input type="hidden" name="paymentMethod" value="gratis-trial">`
        : `<div class="tf-pay-methods">
             <label class="tf-var-opt">
               <input type="radio" name="paymentMethod" value="transfer-bank" checked>
               <span><strong>Transfer Bank Langsung</strong><small>BCA / Mandiri / BRI / BSI &middot; Verifikasi cepat</small></span>
             </label>
             <label class="tf-var-opt">
               <input type="radio" name="paymentMethod" value="qris-va-midtrans">
               <span><strong>QRIS, Virtual Account &amp; E-Wallet</strong><small>QRIS, VA, GoPay, ShopeePay, DANA</small></span>
             </label>
           </div>`;

    root.innerHTML = `
      <form class="tf-checkout-grid" id="tf-checkout-form">
        <div class="tf-card-surface">
          <h2>Data Pelanggan &amp; Usaha</h2>
          <div class="tf-form-grid">
            <label class="tf-field">
              <span>Nama Lengkap *</span>
              <input type="text" name="name" required maxlength="120" placeholder="Contoh: Budi Santoso">
            </label>
            <label class="tf-field">
              <span>Email Aktif *</span>
              <input type="email" name="email" required maxlength="255" placeholder="nama@usaha.com">
            </label>
            <label class="tf-field">
              <span>Nomor WhatsApp *</span>
              <input type="tel" name="phone" required maxlength="30" placeholder="0812xxxxxxxx">
            </label>
            <label class="tf-field">
              <span>Nama Toko / Usaha</span>
              <input type="text" name="business" maxlength="160" placeholder="Contoh: Kedai Kopi Nusantara">
            </label>
          </div>
          <label class="tf-field" style="margin-top:14px;">
            <span>Catatan Tambahan (Opsional)</span>
            <textarea name="notes" rows="3" maxlength="1000" placeholder="Jumlah cabang, jadwal training, atau pertanyaan lainnya"></textarea>
          </label>
          <h3 style="margin-top:24px;">Metode Pembayaran</h3>
          ${paymentSection}
          <div id="tf-checkout-error" class="tf-alert tf-alert--err" hidden></div>
        </div>
        <aside class="tf-card-surface tf-summary-card">
          <h3>Ringkasan Pesanan</h3>
          ${itemsHtml}
          <div class="tf-summary-line"><span>Aktivasi Digital</span><strong>Gratis</strong></div>
          <div class="tf-summary-line tf-summary-total"><span>Total Bayar</span><strong>${formatIDR(total)}</strong></div>
          <button type="submit" class="tf-btn tf-btn--brass tf-btn--full" id="tf-checkout-submit">
            ${total === 0 ? 'Aktifkan Uji Coba Gratis' : 'Buat Pesanan Sekarang'}
          </button>
          <p class="tf-checkout-hint">Pesanan disimpan aman di sistem cadangan PT Trinova Digitama.</p>
        </aside>
      </form>`;

    const form = document.getElementById('tf-checkout-form');
    const errEl = document.getElementById('tf-checkout-error');
    const submitBtn = document.getElementById('tf-checkout-submit');

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      errEl.hidden = true;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Memproses pesanan...';

      const fd = new FormData(form);
      const payload = {
        name: String(fd.get('name') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        business: String(fd.get('business') || '').trim(),
        notes: String(fd.get('notes') || '').trim(),
        paymentMethod: String(fd.get('paymentMethod') || (total === 0 ? 'gratis-trial' : 'transfer-bank')),
        items: cart.map((c) => ({ slug: c.slug, variationId: c.variationId, qty: c.qty })),
      };

      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Gagal memproses pesanan.');
        }

        saveOrderLocally(data.order);
        clearCart();

        const itemLines = data.order.items
          .map((i) => `<li><strong>${escapeHtml(i.name)}</strong> (${escapeHtml(i.variationLabel)}) &times; ${i.qty} &mdash; ${formatIDR(i.subtotal)}</li>`)
          .join('');

        root.innerHTML = `
          <div class="tf-card-surface tf-receipt">
            <span class="tf-plan-tag">Pesanan Tercatat</span>
            <h2>Terima kasih, ${escapeHtml(data.order.name)}!</h2>
            <p>${escapeHtml(data.message)}</p>
            <div class="tf-receipt-meta">
              <div><span>Kode Pesanan</span><strong>${escapeHtml(data.order.ref)}</strong></div>
              <div><span>Status</span><strong>${escapeHtml(data.order.status)}</strong></div>
              <div><span>Total</span><strong>${formatIDR(data.order.total)}</strong></div>
              <div><span>Email</span><strong>${escapeHtml(data.order.email)}</strong></div>
            </div>
            <h3>Detail Paket</h3>
            <ul class="tf-receipt-items">${itemLines}</ul>
            <div class="tf-receipt-actions">
              <a class="tf-btn tf-btn--ink" href="/my-account/">Lihat Riwayat Pesanan</a>
              <a class="tf-btn tf-btn--outline" href="/">Kembali ke Beranda</a>
            </div>
          </div>`;
      } catch (err) {
        errEl.textContent = err.message || 'Terjadi kesalahan jaringan.';
        errEl.hidden = false;
        submitBtn.disabled = false;
        submitBtn.textContent = total === 0 ? 'Aktifkan Uji Coba Gratis' : 'Buat Pesanan Sekarang';
      }
    });
  }

  function renderAccountPage() {
    const root = document.getElementById('tf-account-root');
    if (!root) return;

    const localOrders = getSavedOrders();
    const localHtml =
      localOrders.length === 0
        ? '<p class="tf-muted-note">Belum ada pesanan yang tersimpan di browser ini.</p>'
        : localOrders
            .map(
              (o) => `
              <div class="tf-order-card">
                <div class="tf-order-top">
                  <strong>${escapeHtml(o.ref)}</strong>
                  <span class="tf-plan-tag">${escapeHtml(o.status)}</span>
                </div>
                <p>${o.items.map((i) => `${escapeHtml(i.name)} (${escapeHtml(i.variationLabel)})`).join(', ')}</p>
                <div class="tf-order-foot">
                  <span>${escapeHtml(o.email)}</span>
                  <strong>${formatIDR(o.total)}</strong>
                </div>
              </div>`
            )
            .join('');

    root.innerHTML = `
      <div class="tf-account-grid">
        <section class="tf-card-surface">
          <h2>Lacak Pesanan Server</h2>
          <p class="tf-muted-note">Masukkan kode pesanan (contoh: <code>TF-20270102-AB12</code>) dan email yang dipakai saat checkout.</p>
          <form id="tf-lookup-form" class="tf-form-stack">
            <label class="tf-field">
              <span>Kode Pesanan</span>
              <input type="text" name="ref" required placeholder="TF-YYYYMMDD-XXXX">
            </label>
            <label class="tf-field">
              <span>Email</span>
              <input type="email" name="email" required placeholder="nama@usaha.com">
            </label>
            <button type="submit" class="tf-btn tf-btn--ink">Cek Status Pesanan</button>
          </form>
          <div id="tf-lookup-result" style="margin-top:16px;"></div>
        </section>
        <section class="tf-card-surface">
          <h2>Pesanan Terakhir di Perangkat Ini</h2>
          <div class="tf-order-list">${localHtml}</div>
          <div class="tf-portal-box">
            <strong>Ekosistem PT Trinova Digitama</strong>
            <p>Kembali ke portal utama perusahaan atau lihat katalog paket langganan.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <a class="tf-btn tf-btn--outline" href="${getPortalUrl()}">Portal PT Trinova Digitama</a>
              <a class="tf-btn tf-btn--brass" href="/shop/">Lihat Paket</a>
            </div>
          </div>
        </section>
      </div>`;

    const lookupForm = document.getElementById('tf-lookup-form');
    const lookupRes = document.getElementById('tf-lookup-result');
    lookupForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const fd = new FormData(lookupForm);
      const ref = String(fd.get('ref') || '').trim().toUpperCase();
      const email = String(fd.get('email') || '').trim().toLowerCase();
      lookupRes.innerHTML = '<p class="tf-muted-note">Mencari pesanan...</p>';
      try {
        const res = await fetch(`/api/orders?ref=${encodeURIComponent(ref)}&email=${encodeURIComponent(email)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Pesanan tidak ditemukan.');
        const o = data.order;
        lookupRes.innerHTML = `
          <div class="tf-order-card">
            <div class="tf-order-top">
              <strong>${escapeHtml(o.ref)}</strong>
              <span class="tf-plan-tag">${escapeHtml(o.status)}</span>
            </div>
            <p><strong>${escapeHtml(o.name)}</strong> ${o.business ? '&middot; ' + escapeHtml(o.business) : ''}</p>
            <p>${o.items.map((i) => `${escapeHtml(i.name)} (${escapeHtml(i.variationLabel)}) &times; ${i.qty}`).join('<br>')}</p>
            <div class="tf-order-foot">
              <span>${escapeHtml(o.paymentMethod)}</span>
              <strong>${formatIDR(o.total)}</strong>
            </div>
          </div>`;
      } catch (err) {
        lookupRes.innerHTML = `<div class="tf-alert tf-alert--err">${escapeHtml(err.message)}</div>`;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHeader();
    renderShopPage();
    renderProductPage();
    renderCartPage();
    renderCheckoutPage();
    renderAccountPage();
  });
})();
