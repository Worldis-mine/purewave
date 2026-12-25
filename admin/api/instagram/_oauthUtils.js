import crypto from 'node:crypto';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

export const STATE_COOKIE_NAME = 'pw_ig_oauth_state';
export const STATE_TTL_MS = 10 * 60 * 1000;
export const STATE_TTL_SECONDS = 600;
export const META_GRAPH_VERSION = 'v27.0';

function getServiceAccount() {
  const rawCreds = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!rawCreds) return null;
  const creds = JSON.parse(rawCreds);
  if (typeof creds.private_key === 'string') {
    creds.private_key = creds.private_key.replace(/\\n/g, '\n');
  }
  return creds;
}

export function getFirebaseAdmin() {
  if (getApps().length === 0) {
    const creds = getServiceAccount();
    if (!creds) {
      throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not configured.');
    }
    initializeApp({ credential: cert(creds) });
  }
  return {
    auth: getAuth(),
    db: getFirestore(),
  };
}

export function getOAuthConfig() {
  const appId = process.env.META_APP_ID?.trim() || '';
  const appSecret = process.env.META_APP_SECRET?.trim() || '';
  const redirectUri = process.env.META_REDIRECT_URI?.trim() || '';
  const configId = process.env.META_CONFIG_ID?.trim() || '';
  const stateSecret =
    process.env.META_OAUTH_STATE_SECRET?.trim() || appSecret;

  return { appId, appSecret, redirectUri, configId, stateSecret };
}

export function isValidHttpsUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function applySecurityHeaders(res) {
  res.setHeader(
    'Cache-Control',
    'no-store, no-cache, must-revalidate, private'
  );
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
}

export function hashState(state) {
  return crypto.createHash('sha256').update(state, 'utf8').digest('hex');
}

export function safeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function signStateCookieValue(state, expiresAtMs, secret) {
  const payload = `${state}.${expiresAtMs}`;
  const sig = crypto
    .createHmac('sha256', secret)
    .update(payload, 'utf8')
    .digest('hex');
  return `${payload}.${sig}`;
}

export function verifySignedStateCookie(rawCookieValue, secret) {
  if (typeof rawCookieValue !== 'string' || !secret) return null;
  const parts = rawCookieValue.split('.');
  if (parts.length !== 3) return null;

  const [state, expiresStr, sig] = parts;
  if (!/^[a-f0-9]{64}$/.test(state)) return null;
  if (!/^\d{13}$/.test(expiresStr)) return null;
  if (!/^[a-f0-9]{64}$/.test(sig)) return null;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${state}.${expiresStr}`, 'utf8')
    .digest('hex');

  if (!safeEqualHex(sig, expectedSig)) return null;

  const expiresAtMs = Number(expiresStr);
  if (!Number.isFinite(expiresAtMs) || Date.now() > expiresAtMs) return null;

  return { state, expiresAtMs };
}

export function parseCookie(req, name) {
  const header = req.headers?.cookie;
  if (typeof header !== 'string' || !header) return '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return '';
}

export function buildStateCookieHeader(value, redirectUri) {
  const secureFlag = isValidHttpsUrl(redirectUri) ? '; Secure' : '';
  return `${STATE_COOKIE_NAME}=${encodeURIComponent(
    value
  )}; HttpOnly; SameSite=Lax; Path=/api/instagram; Max-Age=${STATE_TTL_SECONDS}${secureFlag}`;
}

export function buildClearStateCookieHeader(redirectUri) {
  const secureFlag = isValidHttpsUrl(redirectUri) ? '; Secure' : '';
  return `${STATE_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/api/instagram; Max-Age=0${secureFlag}`;
}

export async function verifyAdminRequest(req) {
  const authHeader = req.headers?.authorization || '';
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Missing admin Bearer token.' };
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    return { ok: false, status: 401, error: 'Missing admin Bearer token.' };
  }

  const { auth, db } = getFirebaseAdmin();
  let decoded;
  try {
    decoded = await auth.verifyIdToken(idToken, true);
  } catch {
    return { ok: false, status: 401, error: 'Invalid or expired auth token.' };
  }

  const userSnap = await db.collection('users').doc(decoded.uid).get();
  if (!userSnap.exists || userSnap.data()?.role !== 'admin') {
    return { ok: false, status: 403, error: 'Admin access required.' };
  }

  return { ok: true, uid: decoded.uid, db };
}

export function sendHtml(res, status, title, message) {
  const escape = (s) =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escape(title)}</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; display: flex; min-height: 100vh; align-items: center; justify-content: center; padding: 24px; }
    .card { max-width: 440px; width: 100%; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px; box-shadow: 0 1px 3px rgba(15,23,42,.06); text-align: center; }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { font-size: 14px; color: #475569; margin: 0; line-height: 1.5; }
  </style>
</head>
<body>
  <main class="card">
    <h1>${escape(title)}</h1>
    <p>${escape(message)}</p>
  </main>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(status).send(html);
}
