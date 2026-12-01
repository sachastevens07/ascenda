/**
 * Routine-standard copy from /content. Bundled so detail pages and the logger
 * can fill empty database fields without rewriting enrolments or history.
 */
import busyGym from '../../content/routines/busy-gym-no-problem.json';
import gluteChallenge from '../../content/routines/30-day-glute-challenge.json';
import glutesAndLegs from '../../content/routines/glutes-and-legs-in-8-weeks.json';
import higherGround from '../../content/routines/higher-ground.json';
import machinesMadeEasy from '../../content/routines/machines-made-easy.json';
import quickAscent from '../../content/routines/quick-ascent.json';
import strengthAndStamina from '../../content/routines/strength-and-stamina.json';
import strongAndFit from '../../content/routines/strong-and-fit-in-8-weeks.json';
import strongFoundations from '../../content/routines/strong-foundations-6-weeks.json';
import strongForLife from '../../content/routines/strong-for-life.json';
import summit from '../../content/routines/summit.json';
import theClimb from '../../content/routines/the-climb-in-8-weeks.json';
import theFourDayFoundation from '../../content/routines/the-four-day-foundation.json';
import theTwoDayStart from '../../content/routines/the-two-day-start.json';
import twiceAWeekStrong from '../../content/routines/twice-a-week-strong.json';
import upperBodyStrong from '../../content/routines/upper-body-strong-in-6-weeks.json';
import welcomeBack from '../../content/routines/welcome-back-4-week-restart.json';

import { withoutStretchPromises } from '@/lib/copy';
import { preferredSwapIds, resolveExerciseSlug } from '@/lib/contentGuides';
import {
  CARDIO_PREFERENCES,
  WEEKDAYS,
  type CardioPreference,
  type Weekday,
} from '@/lib/onboardingAnswers';

export type ContentSlot = {
  slug: string;
  role: 'main' | 'secondary' | 'accessory' | 'core' | 'finisher' | null;
  sets: number | null;
  rep_min: number | null;
  rep_max: number | null;
  rest_seconds: number | null;
  target_rir: number | null;
  tempo: string | null;
  progression_rule: 'load' | 'reps' | 'time' | null;
  load_increment_kg: number | null;
  notes: string | null;
  alternatives: string[];
};

export type ContentDay = {
  key: string;
  name: string;
  focus: string;
  coach_note: string;
  estimated_minutes: number | null;
  exercises: ContentSlot[];
};

export type ContentPhase = {
  number: number;
  name: string;
  goal: string;
  weeks: number[];
  days: ContentDay[];
};

export type ContentPlanMilestone = {
  week: number;
  title: string;
  description: string;
};

export type ContentSupportWeek = {
  weeks: number[];
  cardio_session: string | null;
  stretch_routine: string | null;
};

export type ContentSupportDay = {
  key: string;
  type: 'cardio' | 'recovery';
  name: string;
  by_week: ContentSupportWeek[];
};

export type ContentScheduleSlot = {
  weekday: Weekday;
  type: 'strength' | 'cardio' | 'recovery' | 'rest';
  day_key: string | null;
  support_key: string | null;
  optional: boolean;
  finisher: string | null;
  finisher_skip_weeks: number[];
};

export type ContentFinisher = {
  day_key: string;
  cardio_session: string;
  skip_weeks: number[];
};

export type ContentDefaultWeekDay = {
  weekday: Weekday;
  day_key: string;
  name: string;
};

export type ContentWeeklyPlan = {
  strength_days: string[];
  required_cardio_days: string[];
  gym_days_needed: number;
  finishers: Partial<Record<CardioPreference, ContentFinisher[]>>;
  spare_day_cardio: Partial<Record<CardioPreference, string[]>>;
  anytime_extras: string[];
  default_week: ContentDefaultWeekDay[];
};

export type ContentRoutineOverlay = {
  slug: string;
  name: string;
  cover_image_slug: string | null;
  subtitle: string;
  short_description: string;
  goal: string;
  secondary_goals: string[];
  length_weeks: number;
  days_per_week: number;
  session_minutes: number;
  cardio_balanced: boolean;
  schedule_label: string | null;
  tags: string[];
  display_tags: string[];
  plan_reveal_milestones: ContentPlanMilestone[];
  checkpoint_lifts: string[];
  lighter_weeks: number[];
  /** Week 1 is a learning week: one set fewer on everything (routine.week1_learning). */
  week1_learning: boolean;
  who_its_for: string[];
  by_the_end: string[];
  why_this_split: string;
  how_it_works: string[];
  progression_explained: string;
  weekly_structure: string | null;
  weekly_structure_by_preference: Partial<Record<CardioPreference, string>>;
  support_days: ContentSupportDay[];
  weekly_schedule: Partial<Record<CardioPreference, ContentScheduleSlot[]>>;
  weekly_plan: ContentWeeklyPlan | null;
  phases: ContentPhase[];
  next_routine_suggestions: string[];
};

type Json = Record<string, unknown>;

const ROLES = new Set(['main', 'secondary', 'accessory', 'core', 'finisher']);
const RULES = new Set(['load', 'reps', 'time']);

function asRecord(value: unknown): Json {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Json) : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function roleOf(value: unknown): ContentSlot['role'] {
  const role = text(value);
  return ROLES.has(role) ? (role as ContentSlot['role']) : null;
}

function ruleOf(value: unknown): ContentSlot['progression_rule'] {
  const rule = text(value);
  return RULES.has(rule) ? (rule as ContentSlot['progression_rule']) : null;
}

function parseSlot(raw: unknown): ContentSlot | null {
  const item = asRecord(raw);
  const slug = resolveExerciseSlug(text(item.slug));
  if (!slug) return null;
  return {
    slug,
    role: roleOf(item.role),
    sets: num(item.sets),
    rep_min: num(item.rep_min),
    rep_max: num(item.rep_max),
    rest_seconds: num(item.rest_seconds),
    target_rir: num(item.target_rir),
    tempo: text(item.tempo) || null,
    progression_rule: ruleOf(item.progression_rule),
    load_increment_kg: num(item.load_increment_kg),
    notes: text(item.notes) || null,
    alternatives: preferredSwapIds(slug),
  };
}

function parseWeekday(value: unknown): Weekday | null {
  const day = text(value);
  return (WEEKDAYS as readonly string[]).includes(day) ? (day as Weekday) : null;
}

function parseScheduleType(value: unknown): ContentScheduleSlot['type'] | null {
  const type = text(value);
  if (type === 'strength' || type === 'cardio' || type === 'recovery' || type === 'rest') return type;
  return null;
}

function parseSupportDay(raw: unknown): ContentSupportDay | null {
  const item = asRecord(raw);
  const key = text(item.key);
  const type = text(item.type);
  if (!key || (type !== 'cardio' && type !== 'recovery')) return null;
  return {
    key,
    type,
    name: text(item.name) || key,
    by_week: asArray(item.by_week).flatMap((entry) => {
      const row = asRecord(entry);
      const weeks = asArray(row.weeks)
        .map((value) => num(value))
        .filter((value): value is number => value != null);
      if (weeks.length === 0) return [];
      return [
        {
          weeks,
          cardio_session: text(row.cardio_session) || null,
          stretch_routine: text(row.stretch_routine) || null,
        },
      ];
    }),
  };
}

function parseScheduleSlot(raw: unknown): ContentScheduleSlot | null {
  const item = asRecord(raw);
  const weekday = parseWeekday(item.weekday);
  const type = parseScheduleType(item.type);
  if (!weekday || !type) return null;
  return {
    weekday,
    type,
    day_key: text(item.day_key) || null,
    support_key: text(item.support_key) || null,
    optional: item.optional === true,
    finisher: text(item.finisher) || null,
    finisher_skip_weeks: asArray(item.finisher_skip_weeks)
      .map((value) => num(value))
      .filter((value): value is number => value != null),
  };
}

function parseWeeklySchedule(raw: unknown): Partial<Record<CardioPreference, ContentScheduleSlot[]>> {
  const body = asRecord(raw);
  const schedule: Partial<Record<CardioPreference, ContentScheduleSlot[]>> = {};
  for (const key of CARDIO_PREFERENCES) {
    const slots = asArray(body[key])
      .map(parseScheduleSlot)
      .filter((item): item is ContentScheduleSlot => Boolean(item));
    if (slots.length > 0) schedule[key] = slots;
  }
  return schedule;
}

function parseFinisher(raw: unknown): ContentFinisher | null {
  const item = asRecord(raw);
  const day_key = text(item.day_key);
  const cardio_session = text(item.cardio_session);
  if (!day_key || !cardio_session) return null;
  return {
    day_key,
    cardio_session,
    skip_weeks: asArray(item.skip_weeks)
      .map((value) => num(value))
      .filter((value): value is number => value != null),
  };
}

function parseWeeklyPlan(raw: unknown): ContentWeeklyPlan | null {
  const body = asRecord(raw);
  const strength_days = asArray(body.strength_days).map((value) => text(value)).filter(Boolean);
  if (strength_days.length === 0) return null;
  const finishers: Partial<Record<CardioPreference, ContentFinisher[]>> = {};
  const finisherBody = asRecord(body.finishers);
  for (const key of CARDIO_PREFERENCES) {
    const list = asArray(finisherBody[key])
      .map(parseFinisher)
      .filter((item): item is ContentFinisher => Boolean(item));
    if (list.length > 0) finishers[key] = list;
  }
  const spare_day_cardio: Partial<Record<CardioPreference, string[]>> = {};
  const spareBody = asRecord(body.spare_day_cardio);
  for (const key of CARDIO_PREFERENCES) {
    const list = asArray(spareBody[key]).map((value) => text(value)).filter(Boolean);
    if (list.length > 0) spare_day_cardio[key] = list;
  }
  const default_week = asArray(body.default_week).flatMap((rawDay) => {
    const item = asRecord(rawDay);
    const weekday = parseWeekday(item.weekday);
    const day_key = text(item.day_key);
    if (!weekday || !day_key) return [];
    return [{ weekday, day_key, name: text(item.name) || day_key }];
  });
  const required_cardio_days = asArray(body.required_cardio_days).map((value) => text(value)).filter(Boolean);
  return {
    strength_days,
    required_cardio_days,
    gym_days_needed: num(body.gym_days_needed) ?? strength_days.length + required_cardio_days.length,
    finishers,
    spare_day_cardio,
    anytime_extras: asArray(body.anytime_extras).map((value) => text(value)).filter(Boolean),
    default_week,
  };
}

function parseDay(raw: unknown): ContentDay | null {
  const day = asRecord(raw);
  const name = text(day.name);
  if (!name) return null;
  return {
    key: text(day.key),
    name,
    focus: text(day.focus),
    coach_note: text(day.coach_note),
    estimated_minutes: num(day.estimated_minutes),
    exercises: asArray(day.exercises).map(parseSlot).filter((item): item is ContentSlot => Boolean(item)),
  };
}

function parseOverlay(file: unknown): ContentRoutineOverlay | null {
  const body = asRecord(file);
  const routine = asRecord(body.routine);
  const slug = text(routine.slug);
  if (!slug) return null;
  const summary = asRecord(routine.weekly_structure_summary);
  const fine = asRecord(summary.fine);
  const weekly_structure_by_preference: Partial<Record<CardioPreference, string>> = {};
  for (const key of CARDIO_PREFERENCES) {
    const line = text(asRecord(summary[key]).text);
    if (line) weekly_structure_by_preference[key] = line;
  }
  const phases = asArray(body.phases).flatMap((raw) => {
    const phase = asRecord(raw);
    const name = text(phase.name);
    const weeks = asArray(phase.weeks)
      .map((value) => num(value))
      .filter((value): value is number => value != null);
    if (!name) return [];
    return [
      {
        number: num(phase.number) ?? 0,
        name,
        goal: text(phase.goal),
        weeks,
        days: asArray(phase.days).map(parseDay).filter((item): item is ContentDay => Boolean(item)),
      },
    ];
  });
  const milestones = asArray(routine.plan_reveal_milestones).flatMap((raw) => {
    const item = asRecord(raw);
    const week = num(item.week);
    const title = text(item.title);
    if (week == null || !title) return [];
    return [{ week, title, description: text(item.description) }];
  });
  const lighter_weeks = asArray(body.weeks).flatMap((raw) => {
    const item = asRecord(raw);
    if (item.is_lighter_week !== true) return [];
    const week = num(item.week);
    return week == null ? [] : [week];
  });
  return {
    slug,
    name: text(routine.name),
    cover_image_slug: text(routine.cover_image_slug) || null,
    subtitle: text(routine.subtitle),
    short_description: text(routine.short_description),
    goal: text(routine.goal),
    secondary_goals: asArray(routine.secondary_goals).map(text).filter(Boolean),
    length_weeks: num(routine.length_weeks) ?? 0,
    days_per_week: num(routine.days_per_week) ?? 0,
    session_minutes: num(routine.session_minutes) ?? 0,
    cardio_balanced: routine.cardio_balanced === true,
    schedule_label: text(routine.schedule_label) || null,
    tags: asArray(routine.tags).map(text).filter(Boolean),
    display_tags: asArray(routine.display_tags).map(text).filter(Boolean),
    plan_reveal_milestones: milestones,
    checkpoint_lifts: asArray(routine.checkpoint_lifts).map((value) => resolveExerciseSlug(String(value))),
    lighter_weeks,
    week1_learning: routine.week1_learning === true,
    who_its_for: asArray(routine.who_its_for).map(text).filter(Boolean),
    by_the_end: asArray(routine.by_the_end).map(text).filter(Boolean),
    why_this_split: text(routine.why_this_split),
    how_it_works: asArray(routine.how_it_works).map(text).filter(Boolean),
    progression_explained: text(routine.progression_explained),
    weekly_structure:
      text(fine.text) ||
      text(asRecord(summary.avoid).text) ||
      text(asRecord(summary.love).text) ||
      null,
    weekly_structure_by_preference,
    support_days: asArray(body.support_days)
      .map(parseSupportDay)
      .filter((item): item is ContentSupportDay => Boolean(item)),
    weekly_schedule: parseWeeklySchedule(body.weekly_schedule),
    weekly_plan: parseWeeklyPlan(body.weekly_plan),
    phases,
    next_routine_suggestions: asArray(routine.next_routine_suggestions)
      .map((value) => text(value))
      .filter(Boolean),
  };
}

const BY_SLUG = new Map<string, ContentRoutineOverlay>();
for (const file of [
  strongFoundations,
  theTwoDayStart,
  theFourDayFoundation,
  twiceAWeekStrong,
  busyGym,
  quickAscent,
  theClimb,
  glutesAndLegs,
  upperBodyStrong,
  machinesMadeEasy,
  strongAndFit,
  strengthAndStamina,
  strongForLife,
  higherGround,
  summit,
  welcomeBack,
  gluteChallenge,
]) {
  const overlay = parseOverlay(file);
  if (overlay) BY_SLUG.set(overlay.slug, overlay);
}

/** How many routines ship in /content. Used for honest counts in onboarding. */
export function contentRoutineCount(): number {
  return BY_SLUG.size;
}

export function contentRoutine(slugOrId: string): ContentRoutineOverlay | null {
  return BY_SLUG.get(slugOrId) ?? null;
}

export function contentPhaseForWeek(overlay: ContentRoutineOverlay, weekNumber: number): ContentPhase | null {
  return overlay.phases.find((phase) => phase.weeks.includes(weekNumber)) ?? null;
}

export function contentDayFor(
  overlay: ContentRoutineOverlay,
  weekNumber: number,
  day: { name: string; day_key?: string | null }
): ContentDay | null {
  const phase = contentPhaseForWeek(overlay, weekNumber);
  const days = phase?.days ?? overlay.phases.flatMap((item) => item.days);
  const key = day.day_key?.trim() ?? '';
  if (key) {
    const byKey = days.find((item) => item.key === key);
    if (byKey) return byKey;
  }
  const name = day.name.trim().toLowerCase();
  return days.find((item) => item.name.toLowerCase() === name) ?? null;
}

export function gymDaysNeeded(overlay: ContentRoutineOverlay | null | undefined, fallback = 3): number {
  if (!overlay) return fallback;
  return overlay.weekly_plan?.gym_days_needed || overlay.days_per_week || fallback;
}

export function scheduleStrengthDays(overlay: ContentRoutineOverlay | null | undefined): number {
  if (!overlay) return 0;
  return overlay.weekly_plan?.strength_days.length || overlay.days_per_week || 0;
}

export function requiredCardioDays(overlay: ContentRoutineOverlay | null | undefined): number {
  return overlay?.weekly_plan?.required_cardio_days.length ?? 0;
}

/** Card tag: gym_days_needed for cardio-balanced routines, otherwise strength days. */
export function advertisedDaysPerWeek(
  overlay: ContentRoutineOverlay | null | undefined,
  fallback = 3
): number {
  if (!overlay) return fallback;
  if (overlay.cardio_balanced) return gymDaysNeeded(overlay, fallback);
  return overlay.days_per_week || overlay.weekly_plan?.strength_days.length || fallback;
}

export function overlayCardTags(overlay: ContentRoutineOverlay | null | undefined): string[] {
  if (!overlay) return [];
  const tags = overlay.display_tags.length > 0 ? overlay.display_tags : overlay.tags;
  return tags
    .filter((tag) => !/one spot|busy gym friendly|whole gym/i.test(tag))
    .slice(0, 2);
}

export function routineCardDays(routine: { slug: string; id?: string; days_per_week: number }): number {
  return advertisedDaysPerWeek(
    contentRoutine(routine.slug) ?? (routine.id ? contentRoutine(routine.id) : null),
    routine.days_per_week
  );
}

export function daysAWeekLabel(days: number): string {
  return `${days} days a week`;
}

export function contentWeeklyStructure(
  overlay: ContentRoutineOverlay,
  preference: CardioPreference | null | undefined
): string | null {
  if (overlay.cardio_balanced) {
    return overlay.weekly_structure;
  }
  const key = preference && overlay.weekly_structure_by_preference[preference] ? preference : null;
  const line = (key ? overlay.weekly_structure_by_preference[key] : null) ?? overlay.weekly_structure;
  return line ? withoutStretchPromises(line) : null;
}

export function contentSlotFor(day: ContentDay, exerciseId: string, position: number): ContentSlot | null {
  const slug = resolveExerciseSlug(exerciseId);
  return (
    day.exercises.find((item) => item.slug === exerciseId || item.slug === slug) ??
    day.exercises[position - 1] ??
    null
  );
}

/**
 * Sets for one week of a routine. Phase days repeat across their weeks, so the learning
 * week and the lighter week are applied here (same rule as scripts/emit-content-routines-sql.ts):
 * week 1 of a learning routine is one set fewer (never below 2), a lighter week is about
 * 65% of the sets (rounded down, never below 1).
 */
export function setsForWeek(
  sets: number,
  overlay: Pick<ContentRoutineOverlay, 'lighter_weeks' | 'week1_learning'> | null | undefined,
  weekNumber: number
): number {
  if (!overlay) return sets;
  let next = sets;
  if (overlay.week1_learning && weekNumber === 1) next = Math.max(Math.min(2, sets), next - 1);
  if (overlay.lighter_weeks.includes(weekNumber)) next = Math.max(1, Math.floor(next * 0.65));
  return next;
}

/** True for the weeks that must never be padded with extra sets (learning week, lighter week). */
export function isReducedWeek(
  overlay: Pick<ContentRoutineOverlay, 'lighter_weeks' | 'week1_learning'> | null | undefined,
  weekNumber: number
): boolean {
  if (!overlay) return false;
  return (overlay.week1_learning && weekNumber === 1) || overlay.lighter_weeks.includes(weekNumber);
}
