import { createClient } from 'npm:@supabase/supabase-js@2';

/**
 * Brings public.subscriptions up to date for the signed-in user, straight from RevenueCat.
 *
 * The app calls this right after a purchase or restore, and when it opens with an active
 * plan. Without it, server-protected content (exercise animations, routine weeks, Learn,
 * recipes, Coach) waited for the RevenueCat webhook, which can arrive late or not at all in
 * sandbox. The user can't influence what is written: the status comes only from RevenueCat's
 * REST API with our secret key (the same read the webhook does). Logs nothing about her.
 *
 * Secrets: REVENUECAT_SECRET_API_KEY (v1 secret, already set for the webhook).
 */

const ENTITLEMENT = 'ascenda_pro';
const RC_API = 'https://api.revenuecat.com/v1';
type Status = 'trial' | 'active' | 'grace' | 'expired';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}

type RcEntitlement = {
  expires_date?: string | null;
  grace_period_expires_date?: string | null;
  product_identifier?: string;
};

type RcSubscription = {
  period_type?: string;
  billing_issues_detected_at?: string | null;
};

type Snapshot = { status: Status; product: string | null; expires: string | null };

/** Same rules as the webhook's fetchSnapshot. Null when RevenueCat can't be reached. */
async function fetchSnapshot(userId: string, key: string): Promise<Snapshot | null> {
  try {
    const res = await fetch(`${RC_API}/subscribers/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!res.ok) return null;
    const body = (await res.json()) as {
      subscriber?: {
        entitlements?: Record<string, RcEntitlement>;
        subscriptions?: Record<string, RcSubscription>;
      };
    };
    const ent = body.subscriber?.entitlements?.[ENTITLEMENT];
    if (!ent) return { status: 'expired', product: null, expires: null };
    const product = ent.product_identifier ?? null;
    const now = Date.now();
    const expiresMs = ent.expires_date ? Date.parse(ent.expires_date) : Number.POSITIVE_INFINITY;
    const graceMs = ent.grace_period_expires_date ? Date.parse(ent.grace_period_expires_date) : 0;
    const expires = ent.expires_date ?? null;
    if (expiresMs <= now && graceMs <= now) return { status: 'expired', product, expires };
    const sub = product ? body.subscriber?.subscriptions?.[product] : undefined;
    if (expiresMs <= now || sub?.billing_issues_detected_at) return { status: 'grace', product, expires };
    if ((sub?.period_type ?? '').toLowerCase() === 'trial') return { status: 'trial', product, expires };
    return { status: 'active', product, expires };
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ ok: false }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const rcKey = (Deno.env.get('REVENUECAT_SECRET_API_KEY') ?? '').trim();
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!supabaseUrl || !anonKey || !serviceKey || !rcKey) {
    console.log('sync-subscription misconfigured');
    return json({ ok: false, reason: 'unavailable' }, 503);
  }

  // Who is asking: from her own session, never from the request body.
  const asUser = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: userData, error: userError } = await asUser.auth.getUser();
  const userId = userData.user?.id ?? null;
  if (userError || !userId) return json({ ok: false, reason: 'unauthorized' }, 401);

  const snapshot = await fetchSnapshot(userId, rcKey);
  if (!snapshot) return json({ ok: false, reason: 'revenuecat_unavailable' }, 502);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await admin.from('subscriptions').upsert(
    {
      user_id: userId,
      entitlement: ENTITLEMENT,
      status: snapshot.status,
      product_id: snapshot.product,
      expires_at: snapshot.expires,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (error) {
    console.log('sync-subscription write failed');
    return json({ ok: false, reason: 'write_failed' }, 500);
  }
  return json({ ok: true, status: snapshot.status });
});
