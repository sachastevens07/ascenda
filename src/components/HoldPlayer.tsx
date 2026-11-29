import { useCallback, useEffect, useState } from 'react';
import { Modal, StyleSheet, Vibration, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExerciseMediaPlayer } from '@/components/ExerciseMediaPlayer';
import { AppText, IconButton, PrimaryButton, ProgressRing, TextButton } from '@/components/ui';
import { ExerciseThumb } from '@/components/ui/ExerciseThumb';
import { useTheme } from '@/constants/theme';
import { lightTap } from '@/lib/haptics';
import { EXERCISE_DEMO_ASPECT, hasExerciseMediaMatch } from '@/lib/getExerciseMedia';
import { formatHoldShort } from '@/lib/stretches';
import type { HoldPlayStep } from '@/lib/warmupBlocks';
import { formatClock } from '@/lib/workoutLog';
import { useNow } from '@/lib/workout';

const RING_SIZE = 132;

/**
 * Warm-up and cool-down player (redesigned 29 November 2026): a progress bar of every move,
 * the move's demo full width, its name and cue, then one clear target (a countdown ring for
 * holds, a big rep count for reps), what's next, and one main button with Back and Skip.
 */
export function HoldPlayer({
  title,
  steps,
  onClose,
  onComplete,
}: {
  title: string;
  steps: HoldPlayStep[];
  onClose: () => void;
  onComplete: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const { colours, spacing, radius } = useTheme();
  const [index, setIndex] = useState(0);
  const [running, setRunning] = useState(true);
  const [endsAt, setEndsAt] = useState(() =>
    steps[0]?.durationSeconds ? Date.now() + steps[0].durationSeconds * 1000 : Date.now()
  );
  const step = steps[index] ?? null;
  const timed = Boolean(step?.durationSeconds);
  const now = useNow(running && timed, 200);
  const remaining = timed && step?.durationSeconds ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
  const holdDone = timed && remaining <= 0;
  const isLast = index >= steps.length - 1;
  const nextStep = steps[index + 1] ?? null;
  const ringProgress = !timed || !step?.durationSeconds ? 1 : Math.min(1, 1 - remaining / step.durationSeconds);

  // Demo clips are portrait (600 × 720). Size the box to the clip so nothing is cropped, and
  // centre it, rather than a wide box that cut off heads and feet.
  const mediaHeight = Math.round(Math.min(windowHeight * 0.32, (windowWidth - 48) / EXERCISE_DEMO_ASPECT));
  const mediaWidth = Math.round(mediaHeight * EXERCISE_DEMO_ASPECT);

  const startHold = useCallback((next: HoldPlayStep) => {
    if (next.durationSeconds) {
      setEndsAt(Date.now() + next.durationSeconds * 1000);
      setRunning(true);
      return;
    }
    setRunning(false);
  }, []);

  useEffect(() => {
    if (!holdDone || !running) return;
    Vibration.vibrate([0, 300, 200, 300]);
    setRunning(false);
  }, [holdDone, running]);

  function goTo(nextIndex: number) {
    const next = steps[nextIndex];
    if (!next) {
      onComplete();
      return;
    }
    lightTap();
    setIndex(nextIndex);
    startHold(next);
  }

  function togglePause() {
    if (!timed) return;
    setEndsAt(Date.now() + remaining * 1000);
    setRunning((current) => !current);
  }

  if (!step) return null;

  const primaryLabel = timed
    ? holdDone
      ? isLast
        ? 'Finish warm-up'
        : 'Next move'
      : running
        ? 'Pause'
        : 'Resume'
    : isLast
      ? 'Finish warm-up'
      : 'Done, next move';
  const finishLabel = title.toLowerCase().startsWith('cool') ? 'Finish cool-down' : 'Finish warm-up';
  const label = primaryLabel === 'Finish warm-up' ? finishLabel : primaryLabel;

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View
        style={[
          styles.screen,
          { backgroundColor: colours.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 },
        ]}>
        <View style={styles.topBar}>
          <IconButton icon="close" variant="muted" accessibilityLabel="Close" onPress={onClose} />
          <AppText variant="eyebrow" style={{ color: colours.accent, flex: 1, textAlign: 'center' }}>
            {title}
          </AppText>
          <AppText
            variant="bodySm"
            style={[styles.counter, { color: colours.inkMuted, fontVariant: ['tabular-nums'] }]}>
            {index + 1}/{steps.length}
          </AppText>
        </View>

        <View style={styles.progress}>
          {steps.map((item, stepIndex) => (
            <View
              key={item.key}
              style={[
                styles.segment,
                {
                  backgroundColor:
                    stepIndex < index ? colours.brand : stepIndex === index ? colours.accent : colours.border,
                },
              ]}
            />
          ))}
        </View>

        {/* Moves without a demo (the cardio pulse-raiser) show no media box at all. */}
        {hasExerciseMediaMatch(step.exerciseId) ? (
        <Animated.View
          key={`media-${step.key}`}
          entering={FadeIn.duration(250)}
          style={[
            styles.media,
            { width: mediaWidth, height: mediaHeight, borderRadius: radius.xl, backgroundColor: '#FFFFFF' },
          ]}>
          <ExerciseMediaPlayer
            exerciseId={step.exerciseId}
            width={mediaWidth}
            height={mediaHeight}
            fallback={<ExerciseThumb exercise={{ id: step.exerciseId, equipment: step.equipment }} size={112} />}
          />
        </Animated.View>
        ) : null}

        <Animated.View key={`text-${step.key}`} entering={FadeInDown.duration(300)} style={{ marginTop: spacing.md }}>
          <AppText variant="title1" style={{ color: colours.ink }}>
            {step.name}
          </AppText>
          <AppText variant="body" style={{ color: colours.inkMuted, marginTop: 6 }}>
            {step.cue}
          </AppText>
          {step.note ? (
            <AppText variant="bodySm" style={{ color: colours.inkMuted, marginTop: 6 }}>
              {step.note}
            </AppText>
          ) : null}
        </Animated.View>

        <View style={styles.target}>
          {timed ? (
            <ProgressRing progress={ringProgress} size={RING_SIZE} stroke={8}>
              <AppText variant="number" style={{ color: colours.ink, fontVariant: ['tabular-nums'] }}>
                {formatClock(remaining)}
              </AppText>
            </ProgressRing>
          ) : (
            <View style={[styles.reps, { backgroundColor: colours.brandSoft, borderRadius: radius.xl }]}>
              <AppText variant="number" style={{ color: colours.brand }}>
                {step.repsLabel ?? ''}
              </AppText>
            </View>
          )}
        </View>

        {nextStep ? (
          <View style={[styles.next, { backgroundColor: colours.surface, borderRadius: radius.lg }]}>
            {hasExerciseMediaMatch(nextStep.exerciseId) ? (
              <ExerciseThumb exercise={{ id: nextStep.exerciseId, equipment: nextStep.equipment }} size={40} />
            ) : null}
            <View style={{ flex: 1 }}>
              <AppText variant="caption" style={{ color: colours.inkMuted }}>
                Up next
              </AppText>
              <AppText variant="bodyStrong" style={{ color: colours.ink }} numberOfLines={1}>
                {nextStep.name}
                {nextStep.durationSeconds
                  ? ` · ${formatHoldShort(nextStep.durationSeconds)}`
                  : nextStep.repsLabel
                    ? ` · ${nextStep.repsLabel}`
                    : ''}
              </AppText>
            </View>
          </View>
        ) : null}

        <PrimaryButton
          label={label}
          onPress={() => {
            if (!timed || holdDone) {
              goTo(index + 1);
              return;
            }
            togglePause();
          }}
        />
        <View style={styles.secondary}>
          <TextButton
            label="Back"
            onPress={() => goTo(index - 1)}
            disabled={index === 0}
            style={{ opacity: index === 0 ? 0 : 1 }}
          />
          {timed && !holdDone ? <TextButton label="Skip" onPress={() => goTo(index + 1)} /> : <View />}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 24,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  counter: {
    width: 40,
    textAlign: 'right',
  },
  progress: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 12,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  media: {
    marginTop: 16,
    alignSelf: 'center',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  target: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: RING_SIZE + 16,
  },
  reps: {
    paddingHorizontal: 32,
    paddingVertical: 20,
  },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    marginBottom: 12,
  },
  secondary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
    minHeight: 44,
    alignItems: 'center',
  },
});
