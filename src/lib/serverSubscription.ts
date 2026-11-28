/**
 * Keeps the server's copy of her subscription (public.subscriptions) in step with RevenueCat.
 *
 * Server-protected content (exercise animations, routine weeks, Learn, recipes, Coach) checks
 * that table. It used to wait for the RevenueCat webhook, so content could stay locked for a
 * while after a purchase. The sync-subscription Edge Function re-reads RevenueCat with our
 * secret key and writes the row; this only asks it to run.
 */
import { supabase } from '@/lib/supabase';

let inflight: Promise<boolean> | null = null;
let lastRun = 0;

/** True when the server row was refreshed. Calls within 5 seconds share one request. */
export function syncServerSubscription(force = false): Promise<boolean> {
  if (inflight) return inflight;
  if (!force && Date.now() - lastRun < 5000) return Promise.resolve(true);
  inflight = (async () => {
    try {
      const { data, error } = await supabase.functions.invoke('sync-subscription', { body: {} });
      lastRun = Date.now();
      if (__DEV__) {
        if (error) {
          const status = (error as { context?: { status?: number } }).context?.status;
          let reason = error.message;
          try {
            const context = (error as { context?: Response }).context;
            if (context && typeof context.clone === 'function') reason = JSON.stringify(await context.clone().json());
          } catch {
            /* no body */
          }
          console.warn('[sync-subscription]', status ?? 'no status', reason);
        } else {
          // "status" is what RevenueCat says right now: trial, active, grace or expired.
          console.log('[sync-subscription]', JSON.stringify(data));
        }
      }
      return !error && Boolean(data && (data as { ok?: boolean }).ok);
    } catch {
      return false;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}
