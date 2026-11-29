import { useSyncExternalStore } from 'react';

/**
 * Under-18 protected mode (decided 29 November 2026: minimum age 16).
 * Set from her saved age range (and from onboarding as soon as she picks it).
 * When on: no Coach or other AI, progress photos, period log, life stage,
 * calorie and macro numbers, analytics or promotional notifications.
 * These features are hidden, never shown as locked or upsold.
 */
let under18 = false;
const listeners = new Set<() => void>();

export function setUnder18(next: boolean): void {
  if (next === under18) return;
  under18 = next;
  for (const listener of listeners) listener();
}

/** For non-React code (analytics, Coach calls, reminders). */
export function isUnder18(): boolean {
  return under18;
}

/** For non-React listeners (analytics switches itself off for under-18s). */
export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useUnder18(): boolean {
  return useSyncExternalStore(subscribe, isUnder18, isUnder18);
}
