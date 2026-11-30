import { catalogueExercise, toBusyGymRemaining } from '@/lib/busyGym';
import type { SessionTodayExercise } from '@/lib/coach';
import {
  fetchActiveEnrolment,
  fetchRoutine,
  getNextRoutineDay,
  routineDayToProgrammeDay,
} from '@/lib/routines';
import { fetchActiveSession, fetchLastFinishedRoutineSession } from '@/lib/sessions';
import type { StartLoggerInput } from '@/lib/startLogger';
import { loadSessionPlan } from '@/lib/workoutLog';

/**
 * What "today's session" means when Coach is opened from Home or a header, not from the logger
 * (30 November 2026: "Short on time" there said there were no exercises, because nothing was sent).
 * - A strength session in progress: its saved plan, applied to that session.
 * - Otherwise her next planned strength day: Use this starts it with Coach's changes.
 */
export type CoachToday =
  | { kind: 'active'; sessionId: string; label: string; exercises: SessionTodayExercise[] }
  | { kind: 'planned'; label: string; exercises: SessionTodayExercise[]; start: StartLoggerInput };

export async function loadCoachToday(): Promise<CoachToday | null> {
  try {
    const active = await fetchActiveSession();
    if (active) {
      if (active.source === 'cardio' || active.source === 'stretch') return null;
      const plan = await loadSessionPlan(active.id);
      const exercises: SessionTodayExercise[] = (plan?.slots ?? []).map((slot) => ({
        exercise_id: slot.exercise.id,
        name: slot.exercise.name,
        role: slot.role ?? 'accessory',
        equipment: slot.exercise.equipment,
        pattern: catalogueExercise(slot.exercise.id)?.pattern ?? 'other',
        sets: slot.sets,
        remaining_sets: slot.sets,
        rep_min: slot.rep_min,
        rep_max: slot.rep_max,
      }));
      if (exercises.length === 0) return null;
      return { kind: 'active', sessionId: active.id, label: plan?.title ?? "Today's session", exercises };
    }

    const enrolment = await fetchActiveEnrolment();
    if (!enrolment) return null;
    const routine = await fetchRoutine(enrolment.routine_id);
    if (!routine) return null;
    const last = await fetchLastFinishedRoutineSession(enrolment.id);
    const next = getNextRoutineDay(routine, enrolment, last?.routine_day_id ?? last?.programme_day_id ?? null);
    if (!next || next.day.sessionType !== 'strength') return null;
    const exercises = toBusyGymRemaining(routineDayToProgrammeDay(next.day), {});
    if (exercises.length === 0) return null;
    return {
      kind: 'planned',
      label: next.day.name,
      exercises,
      start: {
        enrolmentId: enrolment.id,
        routineDayId: next.day.id,
        sourceProgrammeDayId: next.day.source_programme_day_id,
      },
    };
  } catch {
    return null;
  }
}
