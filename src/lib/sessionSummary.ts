import type { SessionWin } from '@/lib/activityStats';

/**
 * What the session complete screen shows (research change 1, 1 December 2026).
 * The logger works it out on Finish and hands it over in memory, so the screen
 * opens instantly. If the app restarts in between, the screen shows a simple
 * "Session complete" instead.
 */
export type SessionSummary = {
  sessionId: string;
  dayName: string;
  title: string;
  /** Welcome-back sessions add a line under the title. */
  subtitle: string | null;
  durationSeconds: number | null;
  /** Ticked working sets. */
  sets: number;
  /** Weight x reps over ticked sets, in kg. Zero for bodyweight-only sessions. */
  volumeKg: number;
  wins: SessionWin[];
  fuel: { copy: string; recipeSlug: string; recipeTitle: string } | null;
  /** Show "How did that feel?" on the screen. */
  askFeel: boolean;
  /** When set, Done opens the routine completion review. */
  finishedEnrolmentId: string | null;
};

const summaries = new Map<string, SessionSummary>();

export function putSessionSummary(summary: SessionSummary): void {
  summaries.set(summary.sessionId, summary);
}

export function getSessionSummary(sessionId: string): SessionSummary | null {
  return summaries.get(sessionId) ?? null;
}

export function clearSessionSummary(sessionId: string): void {
  summaries.delete(sessionId);
}

/** Up to 4 wins: personal bests first, then the routine and checkpoint lines, then the rest. */
export function orderSessionWins(wins: SessionWin[], limit = 4): SessionWin[] {
  const rank: Record<SessionWin['kind'], number> = {
    pb: 0,
    routine: 1,
    welcome: 2,
    checkpoint: 3,
    first: 4,
    up: 5,
  };
  return wins
    .map((win, index) => ({ win, index }))
    .sort((a, b) => rank[a.win.kind] - rank[b.win.kind] || a.index - b.index)
    .slice(0, limit)
    .map((item) => item.win);
}
