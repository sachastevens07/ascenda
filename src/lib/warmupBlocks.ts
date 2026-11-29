import catalogue from '../../content/warmups-cooldowns/warmups-cooldowns.json';
import microcopy from '../../content/microcopy/en-GB.json';

import { isFeatureEnabled } from '@/config/features';
import { EQUIPMENT, type Equipment } from '@/lib/exercises';
import { hasExerciseMediaMatch } from '@/lib/getExerciseMedia';
import { usesWeight, type ProgrammeDay, type ProgrammeExercise } from '@/lib/programmes';
import {
  formatWeightInput,
  parseWeight,
  setKey,
  type SetEntry,
} from '@/lib/workoutLog';

export type BlockPlayStatus = 'pending' | 'done' | 'skipped';

export type WarmupMove = {
  slug: string;
  name: string;
  equipment: Equipment;
  cue: string;
  oneSpotAlternative: string | null;
};

export type ResolvedBlockStep = {
  slug: string;
  name: string;
  cue: string;
  note: string | null;
  durationSeconds: number | null;
  reps: number | null;
  perSide: boolean;
  alternativeName: string | null;
  equipment: Equipment;
};

export type ResolvedBlock = {
  id: string;
  name: string;
  kind: 'warmup' | 'cooldown';
  estimatedMinutes: number;
  intro: string;
  steps: ResolvedBlockStep[];
};

export type HoldPlayStep = {
  key: string;
  name: string;
  cue: string;
  note: string | null;
  /** Null means a reps step: she taps Done when she has finished. */
  durationSeconds: number | null;
  repsLabel: string | null;
  equipment: Equipment;
  exerciseId: string;
};

type CatalogueMove = {
  slug: string;
  name: string;
  equipment: string;
  cue: string;
  one_spot_alternative: string | null;
};

type CatalogueStep = {
  slug: string;
  duration_seconds?: number;
  reps?: number;
  per_side?: boolean;
  note?: string;
};

type CatalogueTemplate = {
  id: string;
  name: string;
  kind: 'warmup' | 'cooldown';
  estimated_minutes: number;
  intro: string;
  steps: CatalogueStep[];
};

type LaunchPools = Partial<Record<'pulse' | 'lower' | 'upper' | 'core', CatalogueStep[]>>;

const MOVES: CatalogueMove[] = catalogue.moves as CatalogueMove[];
const LAUNCH_POOLS: LaunchPools = ((catalogue as { launch_pools?: LaunchPools }).launch_pools ?? {}) as LaunchPools;
const TEMPLATES: CatalogueTemplate[] = catalogue.templates as CatalogueTemplate[];

const MOVE_BY_SLUG = new Map(MOVES.map((move) => [move.slug, move]));
const TEMPLATE_BY_ID = new Map(TEMPLATES.map((template) => [template.id, template]));

export const RAMP_UP = [
  { reps: 8, fraction: 0.5 },
  { reps: 5, fraction: 0.75 },
] as const;

function asEquipment(value: string): Equipment {
  return (EQUIPMENT as readonly string[]).includes(value) ? (value as Equipment) : 'machine';
}

function resolveStep(step: CatalogueStep): ResolvedBlockStep | null {
  const move = MOVE_BY_SLUG.get(step.slug);
  if (!move) return null;
  const alt = move.one_spot_alternative ? MOVE_BY_SLUG.get(move.one_spot_alternative) : null;
  return {
    slug: move.slug,
    name: move.name,
    cue: move.cue,
    note: step.note?.trim() || null,
    durationSeconds: typeof step.duration_seconds === 'number' ? step.duration_seconds : null,
    reps: typeof step.reps === 'number' ? step.reps : null,
    perSide: Boolean(step.per_side),
    alternativeName: alt?.name ?? null,
    equipment: asEquipment(move.equipment),
  };
}

const WARMUP_KEEP_WITHOUT_MEDIA = new Set([
  'easy-bike',
  'easy-cross-trainer',
  'easy-rower',
  'easy-incline-walk',
  'single-leg-stand',
]);

function keepWarmupStepWhenStretchesHidden(step: ResolvedBlockStep): boolean {
  return WARMUP_KEEP_WITHOUT_MEDIA.has(step.slug) || hasExerciseMediaMatch(step.slug);
}

/** Small deterministic random generator, so one session's warm-up stays the same all day. */
function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i += 1) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function pickFrom(pool: CatalogueStep[] | undefined, count: number, random: () => number, taken: Set<string>): CatalogueStep[] {
  const options = (pool ?? []).filter((step) => !taken.has(step.slug));
  const picked: CatalogueStep[] = [];
  while (picked.length < count && options.length > 0) {
    const [step] = options.splice(Math.floor(random() * options.length), 1);
    picked.push(step);
    taken.add(step.slug);
  }
  return picked;
}

/**
 * Launch warm-up (stretches hidden, 29 November 2026): built fresh from `launch_pools` each
 * session so it changes from day to day. It used to be the same template with every move
 * that had no demo removed, which left almost every warm-up as bike, squat and glute bridge.
 */
function launchWarmup(template: CatalogueTemplate, seed: string): ResolvedBlock | null {
  const random = seededRandom(`${template.id}:${seed}`);
  const taken = new Set<string>();
  const quick = template.id.endsWith('-quick');
  const focus = template.id.includes('lower') ? 'lower' : template.id.includes('upper') ? 'upper' : 'full';
  const pulse = pickFrom(LAUNCH_POOLS.pulse, 1, random, taken).map((step) =>
    quick && step.duration_seconds ? { ...step, duration_seconds: 90 } : step
  );
  const moves = quick
    ? [...pickFrom(LAUNCH_POOLS.lower, 1, random, taken), ...pickFrom(LAUNCH_POOLS.upper, 1, random, taken)]
    : focus === 'lower'
      ? [...pickFrom(LAUNCH_POOLS.lower, 3, random, taken), ...pickFrom(LAUNCH_POOLS.core, 1, random, taken)]
      : focus === 'upper'
        ? [...pickFrom(LAUNCH_POOLS.upper, 3, random, taken), ...pickFrom(LAUNCH_POOLS.core, 1, random, taken)]
        : [
            ...pickFrom(LAUNCH_POOLS.lower, 2, random, taken),
            ...pickFrom(LAUNCH_POOLS.upper, 1, random, taken),
            ...pickFrom(LAUNCH_POOLS.core, 1, random, taken),
          ];
  const steps = [...pulse, ...moves]
    .flatMap((step) => {
      const resolved = resolveStep(step);
      return resolved ? [resolved] : [];
    })
    .filter(keepWarmupStepWhenStretchesHidden);
  if (steps.length === 0) return null;
  const seconds = steps.reduce((sum, step) => {
    const sides = step.perSide ? 2 : 1;
    return sum + (step.durationSeconds ?? (step.reps ?? 10) * 3) * sides + 10;
  }, 0);
  return {
    id: template.id,
    name: template.name,
    kind: 'warmup',
    estimatedMinutes: Math.max(3, Math.round(seconds / 60)),
    intro: template.intro,
    steps,
  };
}

function applyLaunchWarmupFilter(block: ResolvedBlock): ResolvedBlock | null {
  if (isFeatureEnabled('stretches')) return block;
  if (block.kind === 'cooldown') return null;
  const steps = block.steps.filter(keepWarmupStepWhenStretchesHidden);
  if (steps.length === 0) {
    return {
      ...block,
      estimatedMinutes: 5,
      intro: microcopy.strings.logger.warmup_fallback,
      steps: [],
    };
  }
  const seconds = steps.reduce((sum, step) => sum + (step.durationSeconds ?? 0), 0);
  return {
    ...block,
    steps,
    estimatedMinutes: seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : block.estimatedMinutes,
  };
}

/** `seed` varies the launch warm-up per session (the session id); defaults to today. */
export function getWarmupTemplate(id: string, seed?: string): ResolvedBlock | null {
  const template = TEMPLATE_BY_ID.get(id);
  if (!template) return null;
  if (!isFeatureEnabled('stretches') && template.kind === 'warmup' && Object.keys(LAUNCH_POOLS).length > 0) {
    const built = launchWarmup(template, seed ?? new Date().toISOString().slice(0, 10));
    if (built) return built;
  }
  const steps = template.steps.flatMap((step) => {
    const resolved = resolveStep(step);
    return resolved ? [resolved] : [];
  });
  if (steps.length === 0) return null;
  return applyLaunchWarmupFilter({
    id: template.id,
    name: template.name,
    kind: template.kind,
    estimatedMinutes: template.estimated_minutes,
    intro: template.intro,
    steps,
  });
}

function pickTemplateId(
  kind: 'warmup' | 'cooldown',
  focus: string | null | undefined,
  dayName: string,
  sessionMinutes?: number | null
): string {
  if (sessionMinutes !== null && sessionMinutes !== undefined && sessionMinutes <= 35) {
    return `${kind}-quick`;
  }
  const hay = `${focus ?? ''} ${dayName}`.toLowerCase();
  if (/\bupper\b|\bpush\b|\bpull\b|shoulder|press/.test(hay) && !/full body|full-body/.test(hay)) {
    return `${kind}-upper-body`;
  }
  if (/\blower\b|glute|\bleg\b|squat|hinge/.test(hay)) {
    return `${kind}-lower-body`;
  }
  return `${kind}-full-body`;
}

export function blockForSession(
  kind: 'warmup' | 'cooldown',
  day: Pick<ProgrammeDay, 'name' | 'focus'>,
  sessionMinutes?: number | null,
  seed?: string
): ResolvedBlock | null {
  return getWarmupTemplate(pickTemplateId(kind, day.focus, day.name, sessionMinutes), seed);
}

export function withExtraWarmup(block: ResolvedBlock | null, extra: boolean): ResolvedBlock | null {
  if (!block || !extra || block.kind !== 'warmup') return block;
  const first = block.steps[0];
  if (first && (first.slug === 'easy-bike' || first.slug === 'easy-cross-trainer') && first.durationSeconds) {
    const steps = [{ ...first, durationSeconds: first.durationSeconds + 60 }, ...block.steps.slice(1)];
    return { ...block, steps, estimatedMinutes: block.estimatedMinutes + 1 };
  }
  const extraStep: ResolvedBlockStep = {
    slug: 'easy-bike',
    name: 'Easy bike',
    cue: 'Easy pace, you could chat comfortably.',
    note: 'A little extra warm-up today.',
    durationSeconds: 60,
    reps: null,
    perSide: false,
    alternativeName: 'March on the spot',
    equipment: 'machine',
  };
  return {
    ...block,
    steps: [extraStep, ...block.steps],
    estimatedMinutes: block.estimatedMinutes + 1,
  };
}

export function withBalanceWarmupStep(
  block: ResolvedBlock | null,
  step: {
    slug: string;
    name: string;
    durationSeconds: number;
    perSide: boolean;
    cue: string;
    note: string | null;
  } | null
): ResolvedBlock | null {
  if (!block || !step || block.kind !== 'warmup') return block;
  if (block.steps.some((item) => item.slug === step.slug)) return block;
  const added: ResolvedBlockStep = {
    slug: step.slug,
    name: step.name,
    cue: step.cue,
    note: step.note,
    durationSeconds: step.durationSeconds,
    reps: null,
    perSide: step.perSide,
    alternativeName: null,
    equipment: 'bodyweight',
  };
  const extraSeconds = step.durationSeconds * (step.perSide ? 2 : 1);
  return {
    ...block,
    steps: [...block.steps, added],
    estimatedMinutes: Math.max(block.estimatedMinutes, Math.round((block.estimatedMinutes * 60 + extraSeconds) / 60)),
  };
}

export function formatBlockStepLine(step: ResolvedBlockStep): string {
  const amount = step.durationSeconds
    ? step.durationSeconds >= 60
      ? step.durationSeconds % 60 === 0
        ? `${step.durationSeconds / 60} min`
        : `${Math.floor(step.durationSeconds / 60)} min ${step.durationSeconds % 60} s`
      : `${step.durationSeconds} s`
    : step.reps
      ? step.perSide
        ? `${step.reps} each side`
        : `${step.reps} reps`
      : null;
  return amount ? `${step.name} · ${amount}` : step.name;
}

export function playStepsFromBlock(block: ResolvedBlock): HoldPlayStep[] {
  const steps: HoldPlayStep[] = [];
  for (const [index, step] of block.steps.entries()) {
    const noteParts = [step.note, step.alternativeName ? `Busy? ${step.alternativeName}` : null].filter(
      Boolean
    ) as string[];
    const note = noteParts.join(' ') || null;
    if (step.durationSeconds && step.perSide) {
      for (const side of ['Left', 'Right'] as const) {
        steps.push({
          key: `${block.id}-${index}-${side}`,
          name: `${step.name} · ${side.toLowerCase()}`,
          cue: step.cue,
          note,
          durationSeconds: step.durationSeconds,
          repsLabel: null,
          equipment: step.equipment,
          exerciseId: step.slug,
        });
      }
      continue;
    }
    steps.push({
      key: `${block.id}-${index}`,
      name: step.name,
      cue: step.cue,
      note,
      durationSeconds: step.durationSeconds,
      repsLabel: step.reps
        ? step.perSide
          ? `${step.reps} each side`
          : `${step.reps} reps`
        : null,
      equipment: step.equipment,
      exerciseId: step.slug,
    });
  }
  return steps;
}

export function firstMainLift(day: ProgrammeDay): ProgrammeExercise | null {
  return day.exercises.find((item) => item.role === 'main') ?? day.exercises[0] ?? null;
}

export function canRampUp(item: ProgrammeExercise): boolean {
  return usesWeight(item.exercise.equipment) && (item.exercise.weight_increase_kg ?? 0) >= 0;
}

function incrementKg(item: ProgrammeExercise): number {
  const fromSlot = item.load_increment_kg;
  if (fromSlot && fromSlot > 0) return fromSlot;
  const fromExercise = item.exercise.weight_increase_kg;
  if (fromExercise && fromExercise > 0) return fromExercise;
  return 2.5;
}

export function roundRampWeight(kg: number, increment: number): number {
  const step = increment > 0 ? increment : 0.5;
  const rounded = Math.round(kg / step) * step;
  return Math.max(step, Number(rounded.toFixed(2)));
}

function rampWeight(workingKg: number | null, fraction: number, increment: number): string {
  if (workingKg === null || workingKg <= 0) return '';
  return formatWeightInput(roundRampWeight(workingKg * fraction, increment));
}

/** Two W sets on the first main lift: 8 reps at about 50%, then 5 at about 75%. */
export function applyRampUp(
  day: ProgrammeDay,
  entries: Record<string, SetEntry>,
  alreadyApplied = false
): { day: ProgrammeDay; entries: Record<string, SetEntry> } {
  const main = firstMainLift(day);
  if (!main || !canRampUp(main)) return { day, entries };
  const existing = main.warmup_sets ?? 0;
  if (alreadyApplied && existing === 0) return { day, entries };
  const nextDay: ProgrammeDay = {
    ...day,
    exercises: day.exercises.map((item) =>
      item.position === main.position
        ? { ...item, warmup_sets: Math.max(existing, RAMP_UP.length) }
        : item
    ),
  };
  const slot = nextDay.exercises.find((item) => item.position === main.position) ?? main;
  const working = parseWeight(entries[setKey(slot.exercise.id, 1)]?.weight ?? '');
  const step = incrementKg(slot);
  const nextEntries = { ...entries };
  RAMP_UP.forEach((ramp, index) => {
    const setNumber = -index;
    const key = setKey(slot.exercise.id, setNumber);
    const current = nextEntries[key];
    if (current?.completed) return;
    nextEntries[key] = {
      weight: current?.weight || rampWeight(working, ramp.fraction, step),
      reps: current?.reps || String(ramp.reps),
      completed: false,
      setType: 'warmup',
    };
  });
  return { day: nextDay, entries: nextEntries };
}

export function warmupTemplateCount(): number {
  return TEMPLATES.length;
}

export function warmupMoveCount(): number {
  return MOVES.length;
}
