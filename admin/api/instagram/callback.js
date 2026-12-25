import { FieldValue } from 'firebase-admin/firestore';

import {
  META_GRAPH_VERSION,
  STATE_COOKIE_NAME,
  applySecurityHeaders,
  buildClearStateCookieHeader,
  getFirebaseAdmin,
  getOAuthConfig,
  hashState,
  isValidHttpsUrl,
  parseCookie,
  safeEqualHex,
  sendHtml,
  verifySignedStateCookie,
} from './_oauthUtils.js';

const REQUIRED_SCOPES = ['instagram_basic', 'instagram_content_publish'];

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sendAccountChoicesHtml(res, accounts) {
  const listItems = accounts
    .map((acc) => {
      const label = acc.username ? `@${acc.username} (${acc.id})` : acc.id;
      return `<li>${escapeHtml(label)}</li>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Multiple Instagram Accounts Found</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; display: flex; min-height: 100vh; align-items: center; justify-content: center; padding: 24px; }
    .card { max-width: 480px; width: 100%; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px; box-shadow: 0 1px 3px rgba(15,23,42,.06); }
    h1 { font-size: 20px; margin: 0 0 8px; text-align: center; }
    p { font-size: 14px; color: #475569; margin: 0 0 12px; line-height: 1.5; }
    ul { margin: 0 0 12px; padding-left: 20px; font-size: 14px; color: #0f172a; }
    li { margin-bottom: 4px; }
  </style>
</head>
<body>
  <main class="card">
    <h1>Multiple Instagram Accounts Found</h1>
    <p>More than one Instagram Professional account was returned, so no connection was saved automatically. Restart Unified Login and assign only the single account you want to connect:</p>
    <ul>${listItems}</ul>
    <p>You may close this window and retry from the Admin console.</p>
  </main>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(409).send(html);
}

export async function validateDebugToken({
  accessToken,
  appId,
  appSecret,
  fetchImpl = fetch,
}) {
  const debugUrl = new URL(
    `https://graph.facebook.com/${META_GRAPH_VERSION}/debug_token`
  );
  debugUrl.searchParams.set('input_token', accessToken);

  const debugRes = await fetchImpl(debugUrl.toString(), {
    method: 'GET',
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${appId}|${appSecret}`,
    },
  });

  if (!debugRes.ok) {
    return {
      ok: false,
      status: 502,
      title: 'Token Verification Failed',
      message: 'Could not validate the received token with Meta.',
    };
  }

  const body = await debugRes.json();
  const data = body?.data;
  if (!data || data.is_valid !== true) {
    return {
      ok: false,
      status: 403,
      title: 'Invalid Access Token',
      message: 'Meta reported that the exchanged access token is not valid.',
    };
  }

  if (String(data.app_id || '') !== appId) {
    return {
      ok: false,
      status: 403,
      title: 'Token App Mismatch',
      message: 'The exchanged token does not belong to this Meta application.',
    };
  }

  if (data.type !== 'SYSTEM_USER') {
    return {
      ok: false,
      status: 403,
      title: 'Unexpected Token Type',
      message: `Expected a Business Integration System User token, but Meta returned type "${String(
        data.type || 'unknown'
      )}". Nothing was saved.`,
    };
  }

  const grantedSet = new Set();
  if (Array.isArray(data.scopes)) {
    for (const s of data.scopes) {
      if (typeof s === 'string' && s.trim()) grantedSet.add(s.trim());
    }
  }
  if (Array.isArray(data.granular_scopes)) {
    for (const entry of data.granular_scopes) {
      if (typeof entry?.scope === 'string' && entry.scope.trim()) {
        grantedSet.add(entry.scope.trim());
      }
    }
  }

  const missingScopes = REQUIRED_SCOPES.filter((s) => !grantedSet.has(s));
  if (missingScopes.length > 0) {
    return {
      ok: false,
      status: 403,
      title: 'Missing Required Permissions',
      message: `The authorized token is missing required permission(s): ${missingScopes.join(
        ', '
      )}. Update your Unified Login configuration and retry. Nothing was saved.`,
    };
  }

  return {
    ok: true,
    metaTokenType: data.type,
    grantedScopes: Array.from(grantedSet),
    expiresAt:
      Number.isFinite(Number(data.expires_at)) && Number(data.expires_at) > 0
        ? Number(data.expires_at)
        : null,
  };
}

export async function discoverAssignedInstagramAccount({
  accessToken,
  fetchImpl = fetch,
}) {
  const accountsUrl = new URL(
    `https://graph.facebook.com/${META_GRAPH_VERSION}/me/assigned_instagram_accounts`
  );
  accountsUrl.searchParams.set('fields', 'id,username');

  const accountsRes = await fetchImpl(accountsUrl.toString(), {
    method: 'GET',
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!accountsRes.ok) {
    return {
      ok: false,
      status: 502,
      title: 'Account Lookup Failed',
      message: 'Could not retrieve assigned Instagram accounts from Meta. Nothing was saved.',
    };
  }

  const accountsBody = await accountsRes.json();
  if (!Array.isArray(accountsBody?.data)) {
    return {
      ok: false,
      status: 502,
      title: 'Invalid Account Response',
      message: 'Meta returned an unexpected assigned accounts response. Nothing was saved.',
    };
  }

  const accounts = accountsBody.data
    .map((entry) => ({
      id: typeof entry?.id === 'string' || typeof entry?.id === 'number'
        ? String(entry.id).trim()
        : '',
      username: typeof entry?.username === 'string' ? entry.username.trim() : '',
    }))
    .filter((entry) => entry.id.length > 0);

  if (accounts.length === 0) {
    return {
      ok: false,
      status: 422,
      title: 'No Instagram Account Assigned',
      message: 'No Instagram Professional account was assigned during Unified Login. Reconnect and select an Instagram account. Nothing was saved.',
    };
  }

  if (accounts.length > 1) {
    return {
      ok: false,
      status: 409,
      accounts,
    };
  }

  return { ok: true, account: accounts[0] };
}

function getSingleQueryParam(req, name) {
  const fromQuery = req.query?.[name];
  if (typeof fromQuery === 'string') return fromQuery.trim();
  if (Array.isArray(fromQuery) && typeof fromQuery[0] === 'string') {
    return fromQuery[0].trim();
  }
  try {
    const parsed = new URL(req.url || '', 'https://placeholder.local');
    return (parsed.searchParams.get(name) || '').trim();
  } catch {
    return '';
  }
}

export default async function handler(req, res) {
  applySecurityHeaders(res);

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const { appId, appSecret, redirectUri, stateSecret } = getOAuthConfig();
  res.setHeader('Set-Cookie', buildClearStateCookieHeader(redirectUri));

  if (!appId || !appSecret || !redirectUri || !stateSecret) {
    sendHtml(
      res,
      503,
      'Configuration Incomplete',
      'Server-side Meta OAuth environment variables are not fully configured.'
    );
    return;
  }

  if (!isValidHttpsUrl(redirectUri)) {
    sendHtml(
      res,
      500,
      'Configuration Error',
      'Redirect URI must use HTTPS.'
    );
    return;
  }

  const oauthError = getSingleQueryParam(req, 'error');
  if (oauthError) {
    sendHtml(
      res,
      400,
      'Authorization Cancelled',
      'Instagram authorization was not completed. Please start again from the Admin console.'
    );
    return;
  }

  const code = getSingleQueryParam(req, 'code');
  const queryState = getSingleQueryParam(req, 'state');

  if (!code || code.length > 2048 || !/^[a-f0-9]{64}$/.test(queryState)) {
    sendHtml(
      res,
      400,
      'Invalid Request',
      'Missing or malformed authorization response parameters.'
    );
    return;
  }

  const rawCookie = parseCookie(req, STATE_COOKIE_NAME);
  const verifiedCookie = verifySignedStateCookie(rawCookie, stateSecret);
  if (!verifiedCookie || !safeEqualHex(verifiedCookie.state, queryState)) {
    sendHtml(
      res,
      403,
      'Invalid OAuth State',
      'Security verification failed or the authorization session expired. Please restart the login flow.'
    );
    return;
  }

  let db;
  try {
    ({ db } = getFirebaseAdmin());
  } catch {
    sendHtml(
      res,
      503,
      'Backend Unavailable',
      'Server database credentials are not configured.'
    );
    return;
  }

  const stateHash = hashState(queryState);
  let consumedState;
  try {
    consumedState = await db.runTransaction(async (tx) => {
      const ref = db.collection('oauthStates').doc(stateHash);
      const snap = await tx.get(ref);
      if (!snap.exists) {
        return { ok: false, reason: 'invalid' };
      }

      const data = snap.data();
      if (data?.consumed === true) {
        return { ok: false, reason: 'replayed' };
      }

      const expiresAtMs = Number(data?.expiresAtMs || 0);
      if (!Number.isFinite(expiresAtMs) || Date.now() > expiresAtMs) {
        tx.delete(ref);
        return { ok: false, reason: 'expired' };
      }

      if (typeof data?.adminUid !== 'string' || !data.adminUid) {
        tx.delete(ref);
        return { ok: false, reason: 'invalid' };
      }

      tx.delete(ref);
      return { ok: true, adminUid: data.adminUid };
    });
  } catch {
    sendHtml(
      res,
      500,
      'Verification Failed',
      'Unable to validate OAuth state safely. Please try again.'
    );
    return;
  }

  if (!consumedState.ok) {
    sendHtml(
      res,
      403,
      'Invalid or Replayed State',
      'This authorization session is invalid, expired, or has already been used.'
    );
    return;
  }

  const tokenUrl = new URL(
    `https://graph.facebook.com/${META_GRAPH_VERSION}/oauth/access_token`
  );
  tokenUrl.searchParams.set('client_id', appId);
  tokenUrl.searchParams.set('client_secret', appSecret);
  tokenUrl.searchParams.set('redirect_uri', redirectUri);
  tokenUrl.searchParams.set('code', code);

  let tokenData;
  try {
    const tokenRes = await fetch(tokenUrl.toString(), {
      method: 'GET',
      cache: 'no-store',
    });
    if (!tokenRes.ok) {
      sendHtml(
        res,
        502,
        'Token Exchange Failed',
        'Meta rejected the authorization code. Please restart the Unified Login flow.'
      );
      return;
    }
    tokenData = await tokenRes.json();
  } catch {
    sendHtml(
      res,
      502,
      'Token Exchange Error',
      'Could not reach Meta servers to complete authorization.'
    );
    return;
  }

  const accessToken =
    typeof tokenData?.access_token === 'string'
      ? tokenData.access_token.trim()
      : '';

  if (!accessToken) {
    sendHtml(
      res,
      502,
      'Invalid Token Response',
      'Meta did not return a valid access token.'
    );
    return;
  }

  let tokenCheck;
  try {
    tokenCheck = await validateDebugToken({ accessToken, appId, appSecret });
  } catch {
    sendHtml(
      res,
      502,
      'Token Verification Error',
      'Could not reach Meta servers to verify the token. Nothing was saved.'
    );
    return;
  }

  if (!tokenCheck.ok) {
    sendHtml(res, tokenCheck.status, tokenCheck.title, tokenCheck.message);
    return;
  }

  let accountCheck;
  try {
    accountCheck = await discoverAssignedInstagramAccount({ accessToken });
  } catch {
    sendHtml(
      res,
      502,
      'Account Lookup Error',
      'Could not reach Meta servers to discover assigned Instagram accounts. Nothing was saved.'
    );
    return;
  }

  if (!accountCheck.ok) {
    if (accountCheck.status === 409 && Array.isArray(accountCheck.accounts)) {
      sendAccountChoicesHtml(res, accountCheck.accounts);
      return;
    }
    sendHtml(res, accountCheck.status, accountCheck.title, accountCheck.message);
    return;
  }

  const tokenType =
    typeof tokenData?.token_type === 'string'
      ? tokenData.token_type.trim()
      : 'bearer';
  const expiresIn =
    Number.isFinite(Number(tokenData?.expires_in))
      ? Number(tokenData.expires_in)
      : null;

  try {
    await db
      .collection('serverSecrets')
      .doc('instagram')
      .set(
        {
          accessToken,
          tokenType,
          metaTokenType: tokenCheck.metaTokenType,
          grantedScopes: tokenCheck.grantedScopes,
          expiresIn,
          expiresAt: tokenCheck.expiresAt,
          igUserId: accountCheck.account.id,
          igUsername: accountCheck.account.username,
          source: 'unified_login',
          connectedByUid: consumedState.adminUid,
          connectedAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
  } catch {
    sendHtml(
      res,
      500,
      'Storage Error',
      'Authorization succeeded, but the server could not store the token securely.'
    );
    return;
  }

  const accountLabel = accountCheck.account.username
    ? `@${accountCheck.account.username}`
    : accountCheck.account.id;

  sendHtml(
    res,
    200,
    'Instagram Connected',
    `Unified Login verified for ${accountLabel}. The System User Access Token, account ID, and username were saved securely in Firestore (serverSecrets/instagram). You may close this window.`
  );
}
