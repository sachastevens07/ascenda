import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';

/**
 * True when the signed-in user has trial, active or grace `ascenda_pro`.
 * `unknown` means the SQL function is not there yet (paste supabase/subscriptions_p1.sql).
 */
export async function userHasAscendaPro(
  client: SupabaseClient
): Promise<boolean | 'unknown'> {
  const { data, error } = await client.rpc('has_ascenda_pro');
  if (error) {
    const detail = `${error.code ?? ''} ${error.message ?? ''}`;
    if (/has_ascenda_pro|PGRST202|42883|does not exist/i.test(detail)) return 'unknown';
    return false;
  }
  return data === true;
}

/**
 * True when her saved age range is 16 or 17 (minimum age 16, decided 29 November 2026).
 * Evoluma's AI features are for 18 and over, so every AI function refuses these accounts.
 * Read with her own token, so RLS limits it to her row. Missing column or row means not under 18.
 */
export async function userIsUnder18(client: SupabaseClient): Promise<boolean> {
  try {
    const { data: userData } = await client.auth.getUser();
    const userId = userData.user?.id;
    if (!userId) return false;
    const { data, error } = await client.from('profiles').select('age_band').eq('user_id', userId).maybeSingle();
    if (error || !data) return false;
    return (data as { age_band?: string | null }).age_band === '16_17';
  } catch {
    return false;
  }
}

export function ageRestrictedResponse(cors: Record<string, string>): Response {
  return new Response(JSON.stringify({ ok: false, reason: 'age_restricted' }), {
    status: 403,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}
