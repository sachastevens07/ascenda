import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const rawSupabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

/**
 * Must be a full https address (https://<project>.supabase.co). createClient throws on anything else,
 * which crashes a release build on launch (30 November 2026: production had only the project ID).
 * A bare project ID is expanded; anything else counts as missing, so the setup screen shows instead.
 */
function normaliseSupabaseUrl(value: string): string | undefined {
  if (!value) return undefined;
  if (/^[a-z0-9]{20}$/.test(value)) return `https://${value}.supabase.co`;
  return /^https:\/\/[^\s/]+/.test(value) ? value.replace(/\/+$/, '') : undefined;
}
const supabaseUrl = normaliseSupabaseUrl(rawSupabaseUrl);

/**
 * False when the build has no Supabase keys (e.g. an EAS build made before the
 * EXPO_PUBLIC_ variables were added on expo.dev). The root layout then shows a
 * "setup problem" screen instead of the app crashing on launch.
 */
export const SUPABASE_CONFIGURED = Boolean(supabaseUrl && supabasePublishableKey);

if (!SUPABASE_CONFIGURED) {
  console.error(
    'Missing or malformed Supabase keys (EXPO_PUBLIC_SUPABASE_URL must look like https://<project>.supabase.co). Locally: copy .env.example to .env and restart `npx expo start`. EAS builds: add the EXPO_PUBLIC_ variables on expo.dev, then build again.'
  );
}

export const supabase = createClient(
  supabaseUrl || 'https://missing-config.supabase.co',
  supabasePublishableKey || 'missing-key',
  {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  }
);

// Only refresh the session token while the app is in the foreground.
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
