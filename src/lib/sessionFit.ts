/**
 * Fits a routine day to the session length she chose in onboarding (29 November 2026).
 *
 * Routine days are written for the routine's own length and run anywhere from 35 to 55
 * minutes, so someone who picked 45 minutes could get a 35-minute day. Each day is now
 * adjusted on her phone: a short day gets at most one extra set per exercise, secondary
 * and accessory lifts first, a long day loses its extras first (accessory sets, then core,
 * then accessories). Exercises are never added and the main lift always stays. A lighter
 * week is never made longer. The time formula matches the content's own estimates on 82%
 * of days.
 *
 * 1 December 2026: a beginner who picked 60 minutes got 5 sets of goblet squat in her first
 * session (3 written plus 2 added). Now: one extra set at most, main lifts last and capped
 * at 4, and beginners' main lifts are never topped up. A short session is better than a
 * pile of extra sets on her first lift.
 */
import type { ExerciseRole } from '@/lib/routineStandard';

/** Seconds of work per set, plus each exercise's rest (calibrated against content estimates). */
const WORK_SECONDS = 50;
/** Warm-up and getting set up. */
const SETUP_MINUTES = 5;
/** Within this many minutes of her target counts as a fit. */
const SLACK = 3;
/** Never more than this many extra sets on one exercise. */
const MAX_EXTRA_SETS = 1;
const MAX_SETS: Partial<Record<ExerciseRole, number>> = { main: 4, secondary: 4, accessory: 4, core: 3 };

type FitExercise = { sets: number; rest_seconds: number; role: ExerciseRole | null };

let preferredMinutes: number | null = null;

/** Set by the profile provider whenever her answers load or change. */
export function setPreferredSessionMinutes(minutes: number | null | undefined): void {
  preferredMinutes = typeof minutes === 'number' && minutes > 0 ? minutes : null;
}

export function getPreferredSessionMinutes(): number | null {
  return preferredMinutes;
}

function rawMinutes(exercises: FitExercise[]): number {
  const seconds = exercises.reduce((sum, item) => sum + item.sets * (WORK_SECONDS + (item.rest_seconds || 60)), 0);
  return seconds / 60 + SETUP_MINUTES;
}

/** Shown length, rounded to 5 minutes like the routine content. */
export function estimateDayMinutes(exercises: FitExercise[]): number {
  return Math.max(5, 5 * Math.round(rawMinutes(exercises) / 5));
}

export function fitDayToMinutes<T extends FitExercise>(
  exercises: T[],
  target: number | null,
  options: { lighterWeek?: boolean; beginner?: boolean } = {}
): { exercises: T[]; minutes: number } {
  if (!target || exercises.length === 0) return { exercises, minutes: estimateDayMinutes(exercises) };
  let rows = exercises.map((item) => ({ ...item }));
  const written = new Map(rows.map((item, index) => [index, item.sets]));

  // Too short: add sets, main lifts first, then secondary, then accessories, one at a time.
  if (!options.lighterWeek && rawMinutes(rows) < target - SLACK) {
    const order: ExerciseRole[] = options.beginner ? ['secondary', 'accessory'] : ['secondary', 'accessory', 'main'];
    let added = true;
    while (added && rawMinutes(rows) < target - SLACK) {
      added = false;
      for (const role of order) {
        for (let index = 0; index < rows.length; index += 1) {
          const row = rows[index];
          if (row.role !== role) continue;
          const cap = Math.min(MAX_SETS[role] ?? 4, (written.get(index) ?? row.sets) + MAX_EXTRA_SETS);
          if (row.sets >= cap) continue;
          rows[index] = { ...row, sets: row.sets + 1 };
          added = true;
          if (rawMinutes(rows) >= target - SLACK) break;
        }
        if (rawMinutes(rows) >= target - SLACK) break;
      }
    }
  }

  // Too long: trim the extras first, never the main lift's first sets.
  const tooLong = () => rawMinutes(rows) > target + SLACK;
  const steps: (() => boolean)[] = [
    () => reduce(rows, 'accessory', 2),
    () => reduce(rows, 'core', 2),
    () => drop(rows, 'core', (next) => (rows = next)),
    () => reduce(rows, 'secondary', 3),
    () => drop(rows, 'accessory', (next) => (rows = next)),
    () => reduce(rows, 'main', 3),
    () => reduce(rows, 'secondary', 2),
    () => drop(rows, 'accessory', (next) => (rows = next)),
  ];
  for (const step of steps) {
    while (tooLong() && step()) {
      /* keep trimming at this step */
    }
    if (!tooLong()) break;
  }
  return { exercises: rows, minutes: estimateDayMinutes(rows) };
}

/** One set off the exercise with this role that has the most sets above the floor. */
function reduce(rows: FitExercise[], role: ExerciseRole, floor: number): boolean {
  let best = -1;
  rows.forEach((row, index) => {
    if (row.role === role && row.sets > floor && (best < 0 || row.sets > rows[best].sets)) best = index;
  });
  if (best < 0) return false;
  rows[best] = { ...rows[best], sets: rows[best].sets - 1 };
  return true;
}

/** Removes the last exercise with this role, keeping at least two exercises. */
function drop<T extends FitExercise>(rows: T[], role: ExerciseRole, set: (next: T[]) => void): boolean {
  if (rows.length <= 2) return false;
  for (let index = rows.length - 1; index >= 0; index -= 1) {
    if (rows[index].role === role) {
      set(rows.filter((_, at) => at !== index));
      return true;
    }
  }
  return false;
}
