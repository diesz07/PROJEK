import crypto from 'node:crypto';

const ORDERS_KEY = 'trinova-fintech/orders.json';
const STATIC_PREFIX = 'static:fintech:';

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

const PLANS = [
  {
    id: 18,
    slug: 'trinova-starter-gratis',
    name: 'Trinova Starter (Gratis Bulan ke-1)',
    shortName: 'Trinova Starter',
    tag: 'Gratis Bulan 1',
    summary: 'Gratis 1 bulan pertama (1x uji coba pengguna baru) untuk mulai memakai aplikasi kasir dan pencatatan stok dasar.',
    image: '/assets/images/trinova-cover-starter.jpg',
    variations: [
      { id: 'starter-trial', label: 'Gratis 1 Bulan (Uji Coba 1x)', price: 0, period: 'bln ke-1' },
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
    summary: 'Paket menengah favorit UMKM berkembang: Aplikasi Kasir & Stok real-time, Pembukuan Otomatis, dan Dashboard Laporan.',
    image: '/assets/images/trinova-cover-business.jpg',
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
    summary: 'Paket tinggi untuk bisnis berkembang dan multi-cabang dengan laporan konsolidasi, pembukuan lengkap, dan prioritas support.',
    image: '/assets/images/trinova-cover-pro.jpg',
    variations: [
      { id: 'pro-monthly', label: 'Bulanan', price: 349000, period: '/ bulan' },
      { id: 'pro-yearly', label: 'Tahunan (Hemat 2 Bulan)', price: 3490000, period: '/ tahun', regularPrice: 4188000 },
    ],
  },
];

const PAYMENT_METHODS = new Set(['gratis-trial', 'transfer-bank', 'qris-va-midtrans']);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...SECURITY_HEADERS,
    },
  });
}

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.length <= 255;
}

function findPlanVariation(slug, variationId) {
  const plan = PLANS.find((p) => p.slug === slug);
  if (!plan) return null;
  const variation = plan.variations.find((v) => v.id === variationId) || plan.variations[0];
  return { plan, variation };
}

function generateOrderRef() {
  const now = new Date();
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
  const code = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `TF-${ymd}-${code}`;
}

async function readOrders(env) {
  if (!env.TRINOVA_KV) return [];
  const data = await env.TRINOVA_KV.get(ORDERS_KEY, 'json');
  return Array.isArray(data) ? data : [];
}

async function writeOrders(env, orders) {
  if (!env.TRINOVA_KV) return false;
  await env.TRINOVA_KV.put(ORDERS_KEY, JSON.stringify(orders));
  return true;
}

async function handleApi(request, env, route) {
  const method = request.method.toUpperCase();

  try {
    if (method === 'GET' && (route === '' || route === 'health')) {
      return json({
        ok: true,
        service: 'Trinova Fintech API (Cloudflare Backup)',
        storage_configured: Boolean(env.TRINOVA_KV),
      });
    }

    if (method === 'GET' && route === 'plans') {
      return json({ ok: true, plans: PLANS });
    }

    if (method === 'POST' && route === 'orders') {
      let body = {};
      try {
        body = await request.json();
      } catch (_) {
        body = {};
      }

      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const phone = String(body.phone || '').trim();
      const business = String(body.business || '').trim().slice(0, 160);
      const notes = String(body.notes || '').trim().slice(0, 1000);
      const rawItems = Array.isArray(body.items) ? body.items : [];

      if (!name || name.length > 120) {
        return json({ message: 'Nama lengkap wajib diisi (maks. 120 karakter).' }, 422);
      }
      if (!isValidEmail(email)) {
        return json({ message: 'Format email tidak valid.' }, 422);
      }
      if (!phone || phone.length < 8 || phone.length > 30) {
        return json({ message: 'Nomor WhatsApp/HP wajib diisi (8–30 karakter).' }, 422);
      }
      if (rawItems.length === 0 || rawItems.length > 10) {
        return json({ message: 'Keranjang kosong atau jumlah paket tidak valid.' }, 422);
      }

      const resolvedItems = [];
      let total = 0;
      for (const item of rawItems) {
        const match = findPlanVariation(String(item.slug || ''), String(item.variationId || ''));
        if (!match) {
          return json({ message: 'Paket langganan tidak dikenali.' }, 422);
        }
        const qty = Math.max(1, Math.min(5, Number.parseInt(String(item.qty || 1), 10) || 1));
        const subtotal = match.variation.price * qty;
        total += subtotal;
        resolvedItems.push({
          slug: match.plan.slug,
          name: match.plan.shortName,
          variationId: match.variation.id,
          variationLabel: match.variation.label,
          unitPrice: match.variation.price,
          qty,
          subtotal,
        });
      }

      let paymentMethod = String(body.paymentMethod || 'transfer-bank');
      if (total === 0) paymentMethod = 'gratis-trial';
      if (!PAYMENT_METHODS.has(paymentMethod)) paymentMethod = 'transfer-bank';

      const order = {
        ref: generateOrderRef(),
        status: total === 0 ? 'aktif-uji-coba' : 'menunggu-konfirmasi',
        name,
        email,
        phone,
        business: business || null,
        notes: notes || null,
        paymentMethod,
        currency: 'IDR',
        total,
        items: resolvedItems,
        createdAt: new Date().toISOString(),
        platform: 'cloudflare',
      };

      const existing = await readOrders(env);
      existing.unshift(order);
      const persisted = await writeOrders(env, existing.slice(0, 300));
      console.log(JSON.stringify({ event: 'fintech.order.created', ref: order.ref, total: order.total, persisted }));

      return json({
        ok: true,
        persisted,
        order,
        message:
          total === 0
            ? 'Permintaan uji coba gratis 1 bulan berhasil dicatat di server Cloudflare. Tim Trinova Fintech akan segera mengaktifkan akun Anda.'
            : 'Pesanan paket langganan berhasil dicatat di server Cloudflare. Silakan selesaikan pembayaran sesuai instruksi di bawah.',
      }, 201);
    }

    if (method === 'GET' && route === 'orders') {
      const url = new URL(request.url);
      const ref = String(url.searchParams.get('ref') || '').trim().toUpperCase();
      const email = String(url.searchParams.get('email') || '').trim().toLowerCase();
      if (!ref || !isValidEmail(email)) {
        return json({ message: 'Masukkan kode pesanan dan email yang sesuai.' }, 422);
      }
      const orders = await readOrders(env);
      const found = orders.find((o) => o.ref === ref && o.email === email);
      if (!found) {
        return json({ message: 'Pesanan tidak ditemukan pada server cadangan Cloudflare.' }, 404);
      }
      return json({ ok: true, order: found });
    }

    return json({ message: 'Endpoint Trinova Fintech tidak ditemukan.' }, 404);
  } catch (err) {
    console.error(JSON.stringify({ event: 'fintech.api.error', route, error: err instanceof Error ? err.message : String(err) }));
    return json({ message: 'Terjadi kesalahan pada server API Trinova Fintech.' }, 500);
  }
}

function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    headers.set(k, v);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

const ROUTE_REWRITES = new Map([
  ['/', '/index.html'],
  ['/shop', '/shop.html'],
  ['/shop/', '/shop.html'],
  ['/cart', '/cart.html'],
  ['/cart/', '/cart.html'],
  ['/checkout', '/checkout.html'],
  ['/checkout/', '/checkout.html'],
  ['/my-account', '/my-account.html'],
  ['/my-account/', '/my-account.html'],
]);

function resolveStaticPath(pathname) {
  const mapped = ROUTE_REWRITES.get(pathname);
  if (mapped) return mapped;
  if (pathname === '/product' || pathname.startsWith('/product/')) return '/product.html';
  if (pathname.endsWith('/')) return pathname + 'index.html';
  return pathname;
}

async function serveStaticFromKv(request, env, ctx, assetPath) {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405, headers: SECURITY_HEADERS });
  }

  const cache = caches.default;
  const cacheKey = new Request(new URL(assetPath, request.url).toString(), { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) {
    return method === 'HEAD' ? new Response(null, { status: cached.status, headers: cached.headers }) : cached;
  }

  let found = await env.TRINOVA_KV.getWithMetadata(STATIC_PREFIX + assetPath, 'arrayBuffer');
  let status = 200;
  if (!found.value) {
    found = await env.TRINOVA_KV.getWithMetadata(STATIC_PREFIX + '/404.html', 'arrayBuffer');
    status = 404;
  }
  if (!found.value) {
    return new Response('Not Found', { status: 404, headers: SECURITY_HEADERS });
  }

  const contentType = (found.metadata && found.metadata.contentType) || 'application/octet-stream';
  const isImmutable = assetPath.startsWith('/assets/fonts/') || assetPath.startsWith('/assets/images/');
  const cacheControl =
    status === 404
      ? 'no-cache'
      : isImmutable
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=300, s-maxage=3600';

  const res = new Response(found.value, {
    status,
    headers: {
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
      ...SECURITY_HEADERS,
    },
  });

  if (status === 200) {
    ctx.waitUntil(cache.put(cacheKey, res.clone()));
  }
  return method === 'HEAD' ? new Response(null, { status: res.status, headers: res.headers }) : res;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (pathname === '/api' || pathname.startsWith('/api/')) {
      const route = pathname.replace(/^\/api\/?/, '').replace(/^\/+|\/+$/g, '');
      return handleApi(request, env, route);
    }

    const assetPath = resolveStaticPath(pathname);

    if (env.ASSETS) {
      const target = new URL(assetPath, url.origin);
      const assetRes = await env.ASSETS.fetch(new Request(target, request));
      return withSecurityHeaders(assetRes);
    }

    return serveStaticFromKv(request, env, ctx, assetPath);
  },
};
