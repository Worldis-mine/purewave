import crypto from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';

import {
  META_GRAPH_VERSION,
  STATE_TTL_MS,
  applySecurityHeaders,
  buildStateCookieHeader,
  getOAuthConfig,
  hashState,
  isValidHttpsUrl,
  signStateCookieValue,
  verifyAdminRequest,
} from './_oauthUtils.js';

export default async function handler(req, res) {
  applySecurityHeaders(res);

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  let adminCheck;
  try {
    adminCheck = await verifyAdminRequest(req);
  } catch {
    res.status(503).json({
      error: 'Server authentication backend is not configured.',
    });
    return;
  }

  if (!adminCheck.ok) {
    res.status(adminCheck.status).json({ error: adminCheck.error });
    return;
  }

  const { appId, redirectUri, configId, stateSecret } = getOAuthConfig();
  if (!appId || !redirectUri || !configId || !stateSecret) {
    res.status(503).json({
      error: 'Meta Unified Login server environment variables are incomplete.',
    });
    return;
  }

  if (!isValidHttpsUrl(redirectUri)) {
    res.status(500).json({
      error: 'META_REDIRECT_URI must be a valid HTTPS URL.',
    });
    return;
  }

  const state = crypto.randomBytes(32).toString('hex');
  const stateHash = hashState(state);
  const expiresAtMs = Date.now() + STATE_TTL_MS;

  try {
    await adminCheck.db.collection('oauthStates').doc(stateHash).set({
      adminUid: adminCheck.uid,
      provider: 'meta_instagram_unified_login',
      consumed: false,
      expiresAtMs,
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch {
    res.status(500).json({ error: 'Failed to initialize OAuth state.' });
    return;
  }

  const cookieValue = signStateCookieValue(state, expiresAtMs, stateSecret);
  res.setHeader('Set-Cookie', buildStateCookieHeader(cookieValue, redirectUri));

  const authUrl = new URL(
    `https://www.facebook.com/${META_GRAPH_VERSION}/dialog/oauth`
  );
  authUrl.searchParams.set('client_id', appId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('config_id', configId);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('state', state);

  const wantsJson =
    req.method === 'POST' ||
    String(req.headers?.accept || '').includes('application/json');

  if (wantsJson) {
    res.status(200).json({
      authUrl: authUrl.toString(),
      expiresIn: Math.floor(STATE_TTL_MS / 1000),
    });
    return;
  }

  res.setHeader('Location', authUrl.toString());
  res.status(302).end();
}
