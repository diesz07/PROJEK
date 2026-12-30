import { get, put } from '@vercel/blob';
import { metric } from '@vercel/functions';
import crypto from 'node:crypto';

const USERS_KEY = 'trinova/users.json';
const TOKENS_KEY = 'trinova/tokens.json';
const MESSAGES_KEY = 'trinova/contact-messages.json';
const WORKSPACE_PREFIX = 'trinova/workspaces/';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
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

async function readBlobJson(pathname, fallback) {
  const startedAt = performance.now();
  try {
    const result = await get(pathname, { access: 'private', useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return fallback;
    }
    const text = await new Response(result.stream).text();
    metric('trinova.blob.read_ms', Math.round(performance.now() - startedAt), { outcome: 'hit' });
    return text ? JSON.parse(text) : fallback;
  } catch (err) {
    if (err && (err.name === 'BlobNotFoundError' || String(err.message || '').includes('not found'))) {
      return fallback;
    }
    metric('trinova.blob.read_ms', Math.round(performance.now() - startedAt), { outcome: 'error' });
    throw err;
  }
}

async function writeBlobJson(pathname, value) {
  const startedAt = performance.now();
  try {
    await put(pathname, JSON.stringify(value), {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    });
    metric('trinova.blob.write_ms', Math.round(performance.now() - startedAt), { outcome: 'success' });
  } catch (err) {
    metric('trinova.blob.write_ms', Math.round(performance.now() - startedAt), { outcome: 'error' });
    throw err;
  }
}

function publicUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    created_at: u.created_at,
  };
}

async function authenticate(request) {
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) return null;
  const rawToken = authHeader.slice(7).trim();
  if (!rawToken) return null;
  const tokenHash = sha256(rawToken);
  const tokens = await readBlobJson(TOKENS_KEY, []);
  const entry = tokens.find((t) => t.token_hash === tokenHash);
  if (!entry) return null;
  const users = await readBlobJson(USERS_KEY, []);
  const user = users.find((u) => u.id === entry.user_id);
  if (!user) return null;
  return { user, tokenHash };
}

async function issueToken(userId) {
  const plainTextToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = sha256(plainTextToken);
  const tokens = await readBlobJson(TOKENS_KEY, []);
  tokens.push({
    token_hash: tokenHash,
    user_id: userId,
    created_at: new Date().toISOString(),
  });
  // Keep latest 50 tokens to bound blob size
  const trimmed = tokens.slice(-50);
  await writeBlobJson(TOKENS_KEY, trimmed);
  return plainTextToken;
}

async function readBody(request) {
  try {
    return await request.json();
  } catch (_) {
    return {};
  }
}

function extractRoutePath(request) {
  const url = new URL(request.url);
  const qPath = url.searchParams.get('path');
  if (qPath) return qPath.replace(/^\/+|\/+$/g, '');
  return url.pathname.replace(/^\/api\/?/, '').replace(/^handler\/?/, '').replace(/^\/+|\/+$/g, '');
}

async function handle(request) {
  const method = request.method.toUpperCase();
  const route = extractRoutePath(request);

  try {
    // GET /api/health
    if (method === 'GET' && (route === '' || route === 'health')) {
      const storageReady = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
      return json({
        ok: true,
        service: 'Trinova API (Vercel Backup)',
        storage_configured: storageReady,
      });
    }

    // GET /api/setup/status
    if (method === 'GET' && route === 'setup/status') {
      const users = await readBlobJson(USERS_KEY, []);
      return json({ configured: users.length > 0 });
    }

    // POST /api/setup
    if (method === 'POST' && route === 'setup') {
      const users = await readBlobJson(USERS_KEY, []);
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

      const expected = String(process.env.TRINOVA_SETUP_KEY || '').trim();
      if (!expected) {
        return json(
          { message: 'TRINOVA_SETUP_KEY belum diatur di Vercel Environment Variables.' },
          403
        );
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
      await writeBlobJson(USERS_KEY, [newUser]);
      const token = await issueToken(newUser.id);
      metric('trinova.auth.setup', 1, { outcome: 'success' });
      return json({ token, user: publicUser(newUser) });
    }

    // POST /api/login
    if (method === 'POST' && route === 'login') {
      const data = await readBody(request);
      const email = String(data.email || '').trim().toLowerCase();
      const password = String(data.password || '');
      if (!isValidEmail(email) || !password) {
        return json({ message: 'Email dan kata sandi wajib diisi.' }, 422);
      }
      const users = await readBlobJson(USERS_KEY, []);
      const user = users.find((u) => u.email === email);
      if (!user || !verifyPassword(password, user.password_hash)) {
        metric('trinova.auth.login', 1, { outcome: 'invalid' });
        return json({ message: 'Email atau kata sandi salah.' }, 422);
      }
      const token = await issueToken(user.id);
      metric('trinova.auth.login', 1, { outcome: 'success' });
      return json({ token, user: publicUser(user) });
    }

    // POST /api/contact (Public contact form submission -> persisted to Private Blob)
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

      const messages = await readBlobJson(MESSAGES_KEY, []);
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
      await writeBlobJson(MESSAGES_KEY, messages.slice(0, 200));
      metric('trinova.contact.submitted', 1, { outcome: 'success' });

      return json({
        ok: true,
        saved: true,
        emailed: false,
        id: item.id,
        message: 'Terima kasih. Pesan Anda telah diterima dan tersimpan aman di sistem PT Trinova Digitama.',
      });
    }

    // ---------- AUTHENTICATED ROUTES ----------
    const auth = await authenticate(request);
    if (!auth) {
      return json({ message: 'Unauthenticated.' }, 401);
    }

    // GET /api/user
    if (method === 'GET' && route === 'user') {
      return json(publicUser(auth.user));
    }

    // POST /api/logout
    if (method === 'POST' && route === 'logout') {
      const tokens = await readBlobJson(TOKENS_KEY, []);
      const remaining = tokens.filter((t) => t.token_hash !== auth.tokenHash);
      await writeBlobJson(TOKENS_KEY, remaining);
      return json({ ok: true });
    }

    // GET /api/workspace
    if (method === 'GET' && route === 'workspace') {
      const ws = await readBlobJson(`${WORKSPACE_PREFIX}${auth.user.id}.json`, null);
      return json({ data: ws });
    }

    // PUT /api/workspace
    if (method === 'PUT' && route === 'workspace') {
      const body = await readBody(request);
      if (!body || typeof body.data !== 'object' || body.data === null) {
        return json({ message: 'Payload data workspace tidak valid.' }, 422);
      }
      await writeBlobJson(`${WORKSPACE_PREFIX}${auth.user.id}.json`, body.data);
      metric('trinova.workspace.saved', 1, { outcome: 'success' });
      return json({ ok: true });
    }

    // GET /api/contact-messages
    if (method === 'GET' && route === 'contact-messages') {
      const messages = await readBlobJson(MESSAGES_KEY, []);
      const unread = messages.filter((m) => !m.read_at).length;
      return json({ messages: messages.slice(0, 100), unread_count: unread });
    }

    // PATCH /api/contact-messages/:id/read
    const readMatch = route.match(/^contact-messages\/(\d+)\/read$/);
    if (method === 'PATCH' && readMatch) {
      const msgId = Number(readMatch[1]);
      const messages = await readBlobJson(MESSAGES_KEY, []);
      const target = messages.find((m) => Number(m.id) === msgId);
      if (!target) return json({ message: 'Pesan tidak ditemukan.' }, 404);
      target.read_at = new Date().toISOString();
      await writeBlobJson(MESSAGES_KEY, messages);
      return json({ ok: true, id: msgId, read_at: target.read_at });
    }

    // DELETE /api/contact-messages/:id
    const delMatch = route.match(/^contact-messages\/(\d+)$/);
    if (method === 'DELETE' && delMatch) {
      const msgId = Number(delMatch[1]);
      const messages = await readBlobJson(MESSAGES_KEY, []);
      const next = messages.filter((m) => Number(m.id) !== msgId);
      await writeBlobJson(MESSAGES_KEY, next);
      return json({ ok: true, id: msgId });
    }

    return json({ message: 'Endpoint API tidak ditemukan.' }, 404);
  } catch (err) {
    console.error('[trinova-api-vercel]', err);
    metric('trinova.api.error', 1, { outcome: 'error' });
    return json({ message: 'Terjadi kesalahan pada server API.' }, 500);
  }
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
