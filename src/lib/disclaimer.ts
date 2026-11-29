import { callEmergencyPhrase } from '@/lib/region';

/** Bump this when the wording changes. She is asked to accept again. */
export const DISCLAIMER_VERSION = 3;

export const DISCLAIMER_TITLE = 'Train safely with Evoluma';

export const DISCLAIMER_INTRO =
  "Evoluma gives general fitness information and workout plans for healthy people aged 16 and over. If you're under 18, talk to a parent or guardian before you start. It is not medical advice and does not replace advice from a doctor or other qualified health professional.";

export const DISCLAIMER_CHECK_HEADING =
  'Check with a doctor or other qualified professional before you start if you:';

export const DISCLAIMER_CHECK_ITEMS = [
  'Are pregnant, have given birth in the last year, or are trying to conceive',
  'Have a heart condition, high blood pressure, diabetes, asthma or another long-term health condition',
  'Have an injury, joint or back problem, or have had recent surgery',
  'Take medication that affects your heart rate, blood pressure or balance',
  'Have been told by a professional to limit exercise, or are unsure whether exercise is safe for you',
] as const;

export const DISCLAIMER_STOP_HEADING = 'Stop straight away and get medical help';

/** Names her number when we know her region: "call 911", "call 999", otherwise "call your local emergency number". */
export function disclaimerStopBody(): string {
  return `Stop if you feel chest pain or tightness, severe breathlessness, dizziness or faintness, sudden or sharp pain, or anything that feels wrong. In an emergency, ${callEmergencyPhrase()}.`;
}

export const DISCLAIMER_LIMITS_HEADING = 'Train within your limits.';

export const DISCLAIMER_LIMITS_BODY =
  "Warm up, use weights you can lift with good form, and never train through pain. Suggested weights are estimates based on what you log, not personal prescriptions. Exercise demos and tips are for guidance only; if you're unsure how to do a movement, ask a qualified instructor at your gym.";

export const DISCLAIMER_CLOSE =
  "You choose how and when you train, and you're responsible for doing so safely.";

export const FIRST_SESSION_BULLETS = [
  'This is general fitness information, not medical advice.',
  'Check with a doctor first if you are pregnant, injured or have a health condition.',
  'Stop and get help if you feel chest pain, dizziness or sharp pain.',
  'Use weights you can lift with good form, and never train through pain.',
] as const;

export type DisclaimerFields = {
  disclaimer_version: number | null;
  disclaimer_accepted_at: string | null;
  /** False until supabase/disclaimer.sql has been run. */
  disclaimer_ready: boolean;
};

export function hasAcceptedCurrentDisclaimer(fields: DisclaimerFields | null | undefined): boolean {
  if (!fields?.disclaimer_ready) return true;
  return fields.disclaimer_version === DISCLAIMER_VERSION;
}

export function needsDisclaimerAcceptance(fields: DisclaimerFields | null | undefined): boolean {
  return !hasAcceptedCurrentDisclaimer(fields);
}
