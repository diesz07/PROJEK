import crypto from 'node:crypto';

const USERS_KEY = 'trinova/users.json';
const TOKENS_KEY = 'trinova/tokens.json';
const MESSAGES_KEY = 'trinova/contact-messages.json';
const WORKSPACE_PREFIX = 'trinova/workspaces/';
const STATIC_PREFIX = 'static:company:';

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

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

function sha256(str) {
  return crypto.createHash('sha256').update(str).digest('hex');
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith('scrypt:')) return false;
  const [, salt, hashHex] = stored.split(':');
  if (!salt || !hashHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.length <= 255;
}

async function readKvJson(env, key, fallback) {
  if (!env.TRINOVA_KV) return fallback;
  const val = await env.TRINOVA_KV.get(key, 'json');
  return val === null ? fallback : val;
}

async function writeKvJson(env, key, value) {
  if (!env.TRINOVA_KV) {
    throw new Error('TRINOVA_KV binding is not configured.');
  }
  await env.TRINOVA_KV.put(key, JSON.stringify(value));
}

function publicUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    created_at: u.created_at,
  };
}

async function authenticate(request, env) {
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) return null;
  const rawToken = authHeader.slice(7).trim();
  if (!rawToken) return null;
  const tokenHash = sha256(rawToken);
  const tokens = await readKvJson(env, TOKENS_KEY, []);
  const entry = tokens.find((t) => t.token_hash === tokenHash);
  if (!entry) return null;
  const users = await readKvJson(env, USERS_KEY, []);
  const user = users.find((u) => u.id === entry.user_id);
  if (!user) return null;
  return { user, tokenHash };
}

async function issueToken(env, userId) {
  const plainTextToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = sha256(plainTextToken);
  const tokens = await readKvJson(env, TOKENS_KEY, []);
  tokens.push({
    token_hash: tokenHash,
    user_id: userId,
    created_at: new Date().toISOString(),
  });
  await writeKvJson(env, TOKENS_KEY, tokens.slice(-50));
  return plainTextToken;
}

async function readBody(request) {
  try {
    return await request.json();
  } catch (_) {
    return {};
  }
}

async function handleApi(request, env, route) {
  const method = request.method.toUpperCase();

  try {
    if (method === 'GET' && (route === '' || route === 'health')) {
      return json({
        ok: true,
        service: 'Trinova API (Cloudflare Backup)',
        storage_configured: Boolean(env.TRINOVA_KV),
      });
    }

    if (method === 'GET' && route === 'setup/status') {
      const users = await readKvJson(env, USERS_KEY, []);
      return json({ configured: users.length > 0 });
    }

    if (method === 'POST' && route === 'setup') {
      const users = await readKvJson(env, USERS_KEY, []);
      if (users.length > 0) {
        return json({ message: 'Setup sudah selesai.' }, 409);
      }
      const data = await readBody(request);
      const name = String(data.name || '').trim();
      const email = String(data.email || '').trim().toLowerCase();
      const password = String(data.password || '');
      const confirmation = String(data.password_confirmation || '');
      const setupKey = String(data.setup_key || '');

      if (!name || name.length > 120) return json({ message: 'Nama wajib diisi (maks. 120 karakter).' }, 422);
      if (!isValidEmail(email)) return json({ message: 'Format email tidak valid.' }, 422);
      if (password.length < 12) return json({ message: 'Kata sandi minimal 12 karakter.' }, 422);
      if (password !== confirmation) return json({ message: 'Konfirmasi kata sandi tidak cocok.' }, 422);

      const expected = String(env.TRINOVA_SETUP_KEY || '').trim();
      if (!expected) {
        return json({ message: 'TRINOVA_SETUP_KEY belum diatur di Cloudflare Worker Secrets.' }, 403);
      }
      if (!safeEqual(expected, setupKey)) {
        return json({ message: 'Kode pemasangan tidak valid.' }, 403);
      }

      const newUser = {
        id: 1,
        name,
        email,
        password_hash: hashPassword(password),
        created_at: new Date().toISOString(),
      };
      await writeKvJson(env, USERS_KEY, [newUser]);
      const token = await issueToken(env, newUser.id);
      console.log(JSON.stringify({ event: 'auth.setup', outcome: 'success' }));
      return json({ token, user: publicUser(newUser) });
    }

    if (method === 'POST' && route === 'login') {
      const data = await readBody(request);
      const email = String(data.email || '').trim().toLowerCase();
      const password = String(data.password || '');
      if (!isValidEmail(email) || !password) {
        return json({ message: 'Email dan kata sandi wajib diisi.' }, 422);
      }
      const users = await readKvJson(env, USERS_KEY, []);
      const user = users.find((u) => u.email === email);
      if (!user || !verifyPassword(password, user.password_hash)) {
        console.log(JSON.stringify({ event: 'auth.login', outcome: 'invalid' }));
        return json({ message: 'Email atau kata sandi salah.' }, 422);
      }
      const token = await issueToken(env, user.id);
      console.log(JSON.stringify({ event: 'auth.login', outcome: 'success' }));
      return json({ token, user: publicUser(user) });
    }

    if (method === 'POST' && route === 'contact') {
      const data = await readBody(request);
      const name = String(data.name || '').trim();
      const email = String(data.email || '').trim();
      const company = data.company ? String(data.company).trim().slice(0, 160) : null;
      const message = String(data.message || '').trim();

      if (!name || name.length > 120) return json({ message: 'Nama wajib diisi (maks. 120 karakter).' }, 422);
      if (!isValidEmail(email)) return json({ message: 'Format email tidak valid.' }, 422);
      if (message.length < 10 || message.length > 3000) {
        return json({ message: 'Pesan harus berisi 10 hingga 3000 karakter.' }, 422);
      }

      const messages = await readKvJson(env, MESSAGES_KEY, []);
      const nextId = messages.reduce((max, m) => Math.max(max, Number(m.id || 0)), 0) + 1;
      const item = {
        id: nextId,
        name,
        email,
        company: company || null,
        message,
        mail_sent: 0,
        read_at: null,
        created_at: new Date().toISOString(),
      };
      messages.unshift(item);
      await writeKvJson(env, MESSAGES_KEY, messages.slice(0, 200));
      console.log(JSON.stringify({ event: 'contact.submitted', id: item.id, outcome: 'success' }));

      return json({
        ok: true,
        saved: true,
        emailed: false,
        id: item.id,
        message: 'Terima kasih. Pesan Anda telah diterima dan tersimpan aman di sistem cadangan Cloudflare PT Trinova Digitama.',
      });
    }

    const auth = await authenticate(request, env);
    if (!auth) {
      return json({ message: 'Unauthenticated.' }, 401);
    }

    if (method === 'GET' && route === 'user') {
      return json(publicUser(auth.user));
    }

    if (method === 'POST' && route === 'logout') {
      const tokens = await readKvJson(env, TOKENS_KEY, []);
      await writeKvJson(env, TOKENS_KEY, tokens.filter((t) => t.token_hash !== auth.tokenHash));
      return json({ ok: true });
    }

    if (method === 'GET' && route === 'workspace') {
      const ws = await readKvJson(env, `${WORKSPACE_PREFIX}${auth.user.id}.json`, null);
      return json({ data: ws });
    }

    if (method === 'PUT' && route === 'workspace') {
      const body = await readBody(request);
      if (!body || typeof body.data !== 'object' || body.data === null) {
        return json({ message: 'Payload data workspace tidak valid.' }, 422);
      }
      await writeKvJson(env, `${WORKSPACE_PREFIX}${auth.user.id}.json`, body.data);
      return json({ ok: true });
    }

    if (method === 'GET' && route === 'contact-messages') {
      const messages = await readKvJson(env, MESSAGES_KEY, []);
      const unread = messages.filter((m) => !m.read_at).length;
      return json({ messages: messages.slice(0, 100), unread_count: unread });
    }

    const readMatch = route.match(/^contact-messages\/(\d+)\/read$/);
    if (method === 'PATCH' && readMatch) {
      const msgId = Number(readMatch[1]);
      const messages = await readKvJson(env, MESSAGES_KEY, []);
      const target = messages.find((m) => Number(m.id) === msgId);
      if (!target) return json({ message: 'Pesan tidak ditemukan.' }, 404);
      target.read_at = new Date().toISOString();
      await writeKvJson(env, MESSAGES_KEY, messages);
      return json({ ok: true, id: msgId, read_at: target.read_at });
    }

    const delMatch = route.match(/^contact-messages\/(\d+)$/);
    if (method === 'DELETE' && delMatch) {
      const msgId = Number(delMatch[1]);
      const messages = await readKvJson(env, MESSAGES_KEY, []);
      await writeKvJson(env, MESSAGES_KEY, messages.filter((m) => Number(m.id) !== msgId));
      return json({ ok: true, id: msgId });
    }

    return json({ message: 'Endpoint API tidak ditemukan.' }, 404);
  } catch (err) {
    console.error(JSON.stringify({ event: 'api.error', route, error: err instanceof Error ? err.message : String(err) }));
    return json({ message: 'Terjadi kesalahan pada server API.' }, 500);
  }
}

function withSecurityHeaders(response, extra = {}) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    headers.set(k, v);
  }
  for (const [k, v] of Object.entries(extra)) {
    headers.set(k, v);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function resolveStaticPath(pathname) {
  if (pathname === '/' || pathname === '') return '/index.html';
  if (pathname === '/dashboard' || pathname === '/dashboard/') return '/dashboard.html';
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

  if (!found.value && !assetPath.includes('.')) {
    found = await env.TRINOVA_KV.getWithMetadata(STATIC_PREFIX + assetPath + '.html', 'arrayBuffer');
  }
  if (!found.value) {
    found = await env.TRINOVA_KV.getWithMetadata(STATIC_PREFIX + '/404.html', 'arrayBuffer');
    status = 404;
  }
  if (!found.value) {
    return new Response('Not Found', { status: 404, headers: SECURITY_HEADERS });
  }

  const contentType = (found.metadata && found.metadata.contentType) || 'application/octet-stream';
  const isImmutable = assetPath.startsWith('/_next/static/');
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
