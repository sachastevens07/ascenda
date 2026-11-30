import { createClient } from 'npm:@supabase/supabase-js@2';

/**
 * Disconnects Evoluma from her Apple ID before her account is deleted (App Store guideline
 * 5.1.1(v): apps with Sign in with Apple must revoke the user's Apple tokens on deletion).
 *
 * The app asks Apple to confirm (Face ID) just before deleting, and sends the one-time
 * authorization code here. We exchange it for her refresh token and revoke it at once,
 * so nothing is stored and it also works for people who signed in before this existed.
 * Logs nothing about her.
 *
 * Secrets (Supabase, Edge Functions, Secrets):
 *   APPLE_TEAM_ID      10 characters, top right of developer.apple.com/account
 *   APPLE_KEY_ID       10 characters, the "Sign in with Apple" key's ID
 *   APPLE_PRIVATE_KEY  the key file's contents (.p8). With or without the BEGIN/END lines.
 *   APPLE_CLIENT_ID    optional, the app's bundle ID; defaults to app.evoluma
 */

const APPLE = 'https://appleid.apple.com';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type Reason = 'unauthorized' | 'bad_request' | 'not_configured' | 'apple_rejected' | 'failed';

type Fail = { ok: false; reason: Reason; step?: 'config' | 'key' | 'token' | 'revoke'; apple_error?: string; http?: number };

function json(body: { ok: true } | Fail, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}

function base64url(bytes: Uint8Array | string): string {
  const raw = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes;
  let binary = '';
  for (const byte of raw) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Accepts the .p8 file as pasted: with or without header lines, real or escaped line breaks. */
function pkcs8FromP8(p8: string): ArrayBuffer {
  const body = p8
    .replace(/\\n/g, '\n')
    .replace(/-----(BEGIN|END) PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(body);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0)).buffer as ArrayBuffer;
}

/** Apple's client secret: a short-lived ES256 JWT signed with the Sign in with Apple key. */
async function clientSecret(teamId: string, keyId: string, p8: string, clientId: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pkcs8FromP8(p8),
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'ES256', kid: keyId, typ: 'JWT' }));
  const payload = base64url(
    JSON.stringify({ iss: teamId, iat: now, exp: now + 300, aud: APPLE, sub: clientId }),
  );
  const signingInput = `${header}.${payload}`;
  // WebCrypto returns the raw r||s signature, which is exactly what JWS ES256 expects.
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    new TextEncoder().encode(signingInput),
  );
  return `${signingInput}.${base64url(new Uint8Array(signature))}`;
}

async function postForm(path: string, form: Record<string, string>): Promise<Response> {
  return await fetch(`${APPLE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(form).toString(),
    signal: AbortSignal.timeout(10_000),
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ ok: false, reason: 'bad_request' }, 405);

  // Signed-in users only (verify_jwt is on as well).
  const authHeader = req.headers.get('Authorization') ?? '';
  const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });
  const { data: userData } = await userClient.auth.getUser();
  if (!userData.user) return json({ ok: false, reason: 'unauthorized' }, 401);

  let code = '';
  try {
    const body = (await req.json()) as { authorizationCode?: unknown };
    code = typeof body.authorizationCode === 'string' ? body.authorizationCode.trim() : '';
  } catch {
    // Falls through to bad_request.
  }
  if (!code || code.length > 2000) return json({ ok: false, reason: 'bad_request' }, 400);

  const teamId = Deno.env.get('APPLE_TEAM_ID');
  const keyId = Deno.env.get('APPLE_KEY_ID');
  const p8 = Deno.env.get('APPLE_PRIVATE_KEY');
  const clientId = Deno.env.get('APPLE_CLIENT_ID') || 'app.evoluma';
  if (!teamId || !keyId || !p8) {
    console.log('revoke-apple: missing secrets', { teamId: Boolean(teamId), keyId: Boolean(keyId), p8: Boolean(p8) });
    return json({ ok: false, reason: 'not_configured', step: 'config' }, 500);
  }

  // Forgive common paste slips: quotes, spaces, or the Key ID copied as the file name (AuthKey_XXXXXXXXXX.p8).
  const clean = (value: string) => value.replace(/["'\s]/g, '');
  const team = clean(teamId);
  const kid = clean(keyId).replace(/^AuthKey_/i, '').replace(/\.p8$/i, '');
  // Both are 10 letters or digits. Say which one looks wrong (never echo the value).
  if (!/^[A-Z0-9]{10}$/.test(team)) {
    console.log('revoke-apple: APPLE_TEAM_ID is not 10 capital letters or digits', team.length);
    return json({ ok: false, reason: 'not_configured', step: 'config', apple_error: `team_id_format_${team.length}_chars` }, 500);
  }
  if (!/^[A-Z0-9]{10}$/.test(kid)) {
    console.log('revoke-apple: APPLE_KEY_ID is not 10 capital letters or digits', kid.length);
    return json({ ok: false, reason: 'not_configured', step: 'config', apple_error: `key_id_format_${kid.length}_chars` }, 500);
  }

  let secret: string;
  try {
    secret = await clientSecret(team, kid, p8, clean(clientId));
  } catch (error) {
    // The .p8 couldn't be read: usually a partial paste or the wrong file.
    console.log('revoke-apple: key could not be read', (error as Error).name);
    return json({ ok: false, reason: 'not_configured', step: 'key' }, 500);
  }

  // Apple's error bodies are a short code such as {"error":"invalid_client"}; nothing about her.
  const appleError = async (res: Response): Promise<string> => {
    try {
      const body = (await res.json()) as { error?: unknown };
      return typeof body.error === 'string' ? body.error.slice(0, 60) : 'unknown';
    } catch {
      return 'unknown';
    }
  };

  try {

    // 1. Swap the one-time code for her refresh token.
    const tokenRes = await postForm('/auth/token', {
      client_id: clientId,
      client_secret: secret,
      code,
      grant_type: 'authorization_code',
    });
    if (!tokenRes.ok) {
      const code = await appleError(tokenRes);
      console.log('revoke-apple: token exchange refused', tokenRes.status, code);
      return json({ ok: false, reason: 'apple_rejected', step: 'token', apple_error: code, http: tokenRes.status }, 502);
    }
    const tokens = (await tokenRes.json()) as { refresh_token?: string; access_token?: string };
    const token = tokens.refresh_token ?? tokens.access_token;
    const hint = tokens.refresh_token ? 'refresh_token' : 'access_token';
    if (!token) return json({ ok: false, reason: 'apple_rejected', step: 'token', apple_error: 'no_token' }, 502);

    // 2. Revoke it. Apple answers 200 with an empty body on success.
    const revokeRes = await postForm('/auth/revoke', {
      client_id: clientId,
      client_secret: secret,
      token,
      token_type_hint: hint,
    });
    if (!revokeRes.ok) {
      const code = await appleError(revokeRes);
      console.log('revoke-apple: revoke refused', revokeRes.status, code);
      return json({ ok: false, reason: 'apple_rejected', step: 'revoke', apple_error: code, http: revokeRes.status }, 502);
    }
    return json({ ok: true });
  } catch (error) {
    console.log('revoke-apple: request to Apple failed', (error as Error).name);
    return json({ ok: false, reason: 'failed' }, 500);
  }
});
