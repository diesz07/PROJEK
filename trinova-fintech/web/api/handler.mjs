import { get, put } from '@vercel/blob';
import { metric } from '@vercel/functions';
import crypto from 'node:crypto';

const ORDERS_KEY = 'trinova-fintech/orders.json';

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

async function readOrders() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return [];
  const startedAt = performance.now();
  try {
    const result = await get(ORDERS_KEY, { access: 'private', useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) return [];
    const text = await new Response(result.stream).text();
    metric('fintech.blob.read_ms', Math.round(performance.now() - startedAt), { outcome: 'hit' });
    return text ? JSON.parse(text) : [];
  } catch (err) {
    if (err && (err.name === 'BlobNotFoundError' || String(err.message || '').includes('not found'))) {
      return [];
    }
    metric('fintech.blob.read_ms', Math.round(performance.now() - startedAt), { outcome: 'error' });
    throw err;
  }
}

async function writeOrders(orders) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return false;
  const startedAt = performance.now();
  try {
    await put(ORDERS_KEY, JSON.stringify(orders), {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    });
    metric('fintech.blob.write_ms', Math.round(performance.now() - startedAt), { outcome: 'success' });
    return true;
  } catch (err) {
    metric('fintech.blob.write_ms', Math.round(performance.now() - startedAt), { outcome: 'error' });
    throw err;
  }
}

function extractRoute(request) {
  const url = new URL(request.url);
  const qPath = url.searchParams.get('path');
  if (qPath) return qPath.replace(/^\/+|\/+$/g, '');
  return url.pathname.replace(/^\/api\/?/, '').replace(/^handler\/?/, '').replace(/^\/+|\/+$/g, '');
}

function generateOrderRef() {
  const now = new Date();
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
  const code = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `TF-${ymd}-${code}`;
}

async function handle(request) {
  const method = request.method.toUpperCase();
  const route = extractRoute(request);

  try {
    if (method === 'GET' && (route === '' || route === 'health')) {
      return json({
        ok: true,
        service: 'Trinova Fintech API (Vercel Backup)',
        storage_configured: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      });
    }

    if (method === 'GET' && route === 'plans') {
      return json({ ok: true, plans: PLANS });
    }

    if (method === 'POST' && route === 'orders') {
      const startedAt = performance.now();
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
        platform: 'vercel',
      };

      let persisted = false;
      if (process.env.BLOB_READ_WRITE_TOKEN) {
        const existing = await readOrders();
        existing.unshift(order);
        persisted = await writeOrders(existing.slice(0, 300));
      }

      metric('fintech.orders.created', 1, {
        outcome: 'success',
        plan: resolvedItems[0]?.slug || 'unknown',
      });
      metric('fintech.orders.duration_ms', Math.round(performance.now() - startedAt), {
        outcome: 'success',
      });

      return json({
        ok: true,
        persisted,
        order,
        message:
          total === 0
            ? 'Permintaan uji coba gratis 1 bulan berhasil dicatat. Tim Trinova Fintech akan segera mengaktifkan akun Anda.'
            : 'Pesanan paket langganan berhasil dicatat. Silakan selesaikan pembayaran sesuai instruksi di bawah.',
      }, 201);
    }

    if (method === 'GET' && route === 'orders') {
      const url = new URL(request.url);
      const ref = String(url.searchParams.get('ref') || '').trim().toUpperCase();
      const email = String(url.searchParams.get('email') || '').trim().toLowerCase();
      if (!ref || !isValidEmail(email)) {
        return json({ message: 'Masukkan kode pesanan dan email yang sesuai.' }, 422);
      }
      const orders = await readOrders();
      const found = orders.find((o) => o.ref === ref && o.email === email);
      if (!found) {
        return json({ message: 'Pesanan tidak ditemukan pada server cadangan ini.' }, 404);
      }
      return json({ ok: true, order: found });
    }

    return json({ message: 'Endpoint Trinova Fintech tidak ditemukan.' }, 404);
  } catch (err) {
    console.error('[trinova-fintech-vercel]', err);
    metric('fintech.api.error', 1, { outcome: 'error' });
    return json({ message: 'Terjadi kesalahan pada server API Trinova Fintech.' }, 500);
  }
}

export const GET = handle;
export const POST = handle;
