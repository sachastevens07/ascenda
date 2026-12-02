import AsyncStorage from '@react-native-async-storage/async-storage';
import PostHog from 'posthog-react-native';

import { isUnder18, subscribe as onAgeModeChange } from '@/lib/ageMode';

/**
 * Retention analytics (H5).
 *
 * Sends only the named events below. Never attach health data, period dates,
 * body photos, names, emails, weights, reps, quotes, prompts, answers or free-text copy.
 * Properties are allowlisted; anything else is dropped.
 *
 * No API key: every call is a no-op so the app still opens.
 * Dashboards live in the PostHog project (EU), not in the app. See PROGRESS.md.
 */
export const ANALYTICS_EVENTS = [
  'onboarding_completed',
  'onboarding_step_viewed',
  'onboarding_committed',
  'account_saved',
  'social_sign_in',
  'password_reset_requested',
  'password_reset_completed',
  'email_verified',
  'getting_started_item_done',
  'getting_started_completed',
  'getting_started_dismissed',
  'disclaimer_accepted',
  'paywall_viewed',
  'trial_started',
  'trial_converted',
  'subscription_started',
  'session_started',
  'session_completed',
  'set_ticked',
  'planned_week_missed',
  'missed_session_handled',
  'rest_week_used',
  'streak_repaired',
  'welcome_back_shown',
  'welcome_back_completed',
  'reminder_sent',
  'reminder_opened',
  'routine_completed',
  'next_routine_started',
  'learn_article_opened',
  'ai_feature_used',
  'ai_result_accepted',
  'ai_result_rejected',
  'ai_limit_reached',
  'ai_fallback_used',
  'ai_chat_started',
  'ai_tool_called',
  'ai_card_used',
  'checkin_shown',
  'lighter_session_chosen',
  'cardio_builder_opened',
  'custom_cardio_started',
  'custom_cardio_saved',
  'cardio_logged_manually',
  'dev_test_event',
] as const;

export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];

export type AnalyticsPlan = 'none' | 'trial' | 'active' | 'grace' | 'expired';

type AnalyticsValue = string | number | boolean;
type AnalyticsProps = Record<string, AnalyticsValue>;

const ALLOWED_KEYS = new Set([
  'reason',
  'source',
  'type',
  'style',
  'minutes',
  'week_start',
  'plan',
  'env',
  'article_id',
  'routine_id',
  'version',
  'product',
  'feature',
  'chosen',
]);

const BLOCKED_KEY =
  /weight|photo|email|\bname\b|body|quote|rep|kg|goal|text|note|message|copy|title|cue|comment|avatar|prompt|answer|story|image|scan|fridge|ingredient|life.?stage|perimenopause|menopause|period.?log|period_logs|cycle.?date/i;

const HAD_TRIAL_PREFIX = 'analytics_had_trial:';

/** AI features from AGENTS.md v2.5. Call sites arrive with AI1 to AI6. Never send prompt or answer text. */
export const AI_FEATURES = ['coach', 'monthly_recap'] as const;

export type AiFeature = (typeof AI_FEATURES)[number];

export type AiAnalyticsEvent =
  | 'ai_feature_used'
  | 'ai_result_accepted'
  | 'ai_result_rejected'
  | 'ai_limit_reached'
  | 'ai_fallback_used';

export type AnalyticsProduct = 'annual' | 'monthly';

const DEFAULT_HOST = 'https://eu.i.posthog.com';
const ONCE_PREFIX = 'analytics_once:';
/** Profile, Privacy, Usage analytics (PECR statistical-purposes exception: on by default, simple opt-out). */
const OPT_OUT_KEY = 'analytics_opted_out';

let client: PostHog | null | undefined;
let optedOut = false;
let optOutLoaded = false;

/** True when nothing may be sent: she switched analytics off, or she's 16 or 17. */
function blocked(): boolean {
  return optedOut || isUnder18();
}

/** Applies the opt-out to PostHog itself, so its automatic app-open events stop too. */
function applyOptState(): void {
  const instance = client;
  if (!instance || !optOutLoaded) return;
  try {
    void (blocked() ? instance.optOut() : instance.optIn());
  } catch {
    /* Ignore. */
  }
}

onAgeModeChange(applyOptState);

function analyticsEnv(): 'dev' | 'prod' {
  return __DEV__ ? 'dev' : 'prod';
}

function apiKey(): string {
  return process.env.EXPO_PUBLIC_POSTHOG_API_KEY?.trim() ?? '';
}

function host(): string {
  return process.env.EXPO_PUBLIC_POSTHOG_HOST?.trim() || DEFAULT_HOST;
}

function sanitize(properties?: AnalyticsProps): AnalyticsProps | undefined {
  if (!properties) return undefined;
  const out: AnalyticsProps = {};
  for (const [key, value] of Object.entries(properties)) {
    if (!ALLOWED_KEYS.has(key) || BLOCKED_KEY.test(key)) continue;
    if (typeof value === 'string') {
      if (value.length === 0 || value.length > 64) continue;
      out[key] = value;
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      out[key] = value;
    } else if (typeof value === 'boolean') {
      out[key] = value;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function getClient(): PostHog | null {
  if (client !== undefined) return client;
  const key = apiKey();
  if (!key) {
    client = null;
    return null;
  }
  try {
    const instance = new PostHog(key, {
      host: host(),
      // Nothing is sent until her analytics choice has loaded (applyOptState).
      defaultOptIn: false,
      // No location: PostHog won't work out a city or country from the connection (decided 29 November 2026).
      disableGeoip: true,
      captureAppLifecycleEvents: true,
      enableSessionReplay: false,
      disableSurveys: true,
      capturePushNotificationSubscriptions: false,
      capturePushNotificationOpened: false,
    });
    instance.register({ env: analyticsEnv() });
    client = instance;
    return instance;
  } catch {
    client = null;
    return null;
  }
}

export function isAnalyticsEnabled(): boolean {
  return Boolean(apiKey());
}

/** Creates the client if a key is present. Safe to call more than once. */
export function startAnalytics(): void {
  getClient();
  if (optOutLoaded) return;
  AsyncStorage.getItem(OPT_OUT_KEY)
    .then((value) => {
      optedOut = value === '1';
    })
    .catch(() => {})
    .finally(() => {
      optOutLoaded = true;
      applyOptState();
    });
}

/** Her Usage analytics switch. True means analytics are on. */
export async function getAnalyticsAllowed(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(OPT_OUT_KEY)) !== '1';
  } catch {
    return !optedOut;
  }
}

export async function setAnalyticsAllowed(allowed: boolean): Promise<void> {
  optedOut = !allowed;
  optOutLoaded = true;
  if (allowed) await AsyncStorage.removeItem(OPT_OUT_KEY);
  else await AsyncStorage.setItem(OPT_OUT_KEY, '1');
  applyOptState();
}

export function track(event: AnalyticsEvent, properties?: AnalyticsProps): void {
  // Off when she opted out, and always for 16 and 17-year-olds (Children's Code).
  if (blocked() || !optOutLoaded) return;
  try {
    const instance = getClient();
    if (!instance) return;
    instance.capture(event, sanitize(properties));
  } catch {
    /* Analytics must never block logging or navigation. */
  }
}

export function identifyUser(userId: string, plan: AnalyticsPlan): void {
  try {
    const instance = getClient();
    if (!instance || !userId || blocked()) return;
    // Never attach life_stage or period dates. Special-category health data.
    instance.identify(userId, { env: analyticsEnv(), plan });
  } catch {
    /* Ignore identify failures. */
  }
}

export function resetAnalytics(): void {
  try {
    const instance = getClient();
    if (!instance) return;
    instance.reset();
    instance.register({ env: analyticsEnv() });
  } catch {
    /* Ignore reset failures. */
  }
}

/** Fires at most once per device for this key (used for trials, repairs, welcome-back). */
export async function trackOnce(
  key: string,
  event: AnalyticsEvent,
  properties?: AnalyticsProps
): Promise<void> {
  try {
    const storageKey = `${ONCE_PREFIX}${key}`;
    if (await AsyncStorage.getItem(storageKey)) return;
    await AsyncStorage.setItem(storageKey, '1');
  } catch {
    return;
  }
  track(event, properties);
}

/** B2: the check-in card appeared. Never send the option she picked. */
export function trackCheckinShown(sessionId: string): void {
  const id = sessionId.trim();
  if (!id) return;
  void trackOnce(`checkin_shown:${id}`, 'checkin_shown');
}

/** B2: she accepted or declined the lighter offer. Boolean only. */
export function trackLighterSessionChosen(chosen: boolean): void {
  track('lighter_session_chosen', { chosen });
}

/** Learn article screens. Id only, never title or body. */
export function trackLearnArticleOpened(articleId: string): void {
  const id = articleId.trim();
  if (!id) return;
  track('learn_article_opened', { article_id: id });
}

function isAiFeature(value: string): value is AiFeature {
  return (AI_FEATURES as readonly string[]).includes(value);
}

/** v2.5 AI events. Feature slug only. Never pass prompt, answer, photo or recipe text. */
export function trackAi(event: AiAnalyticsEvent, feature: AiFeature): void {
  if (!isAiFeature(feature)) return;
  track(event, { feature });
}

export async function trackTrialStarted(userId: string, product: AnalyticsProduct, trialEndsAt: Date): Promise<void> {
  if (!userId) return;
  try {
    await AsyncStorage.setItem(`${HAD_TRIAL_PREFIX}${userId}`, '1');
  } catch {
    /* Still send the event if storage fails. */
  }
  await trackOnce(`trial_started:${trialEndsAt.toISOString()}`, 'trial_started', { product });
}

/** First paid period. trial_converted only if this account already started a trial. */
export async function trackPaidPlan(userId: string, product: AnalyticsProduct): Promise<void> {
  if (!userId) return;
  await trackOnce(`subscription_started:${userId}`, 'subscription_started', { product });
  try {
    if ((await AsyncStorage.getItem(`${HAD_TRIAL_PREFIX}${userId}`)) !== '1') return;
  } catch {
    return;
  }
  await trackOnce(`trial_converted:${userId}`, 'trial_converted', { product });
}
