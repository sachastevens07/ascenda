import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { showDialog } from '@/components/Dialog';
import { AppText, Chip, PrimaryButton, TextButton, openRecipe } from '@/components/ui';
import { useTheme } from '@/constants/theme';
import type { SessionWin } from '@/lib/activityStats';
import { CHECKIN, type SessionFeel } from '@/lib/checkin';
import { fillCopy, sessionCompleteCopy } from '@/lib/copy';
import { selectionTap, successTap } from '@/lib/haptics';
import { ensureMyReferralCode, inviteLinkForCode } from '@/lib/referrals';
import { maybeAskSessionReminders } from '@/lib/reminders';
import { clearSessionSummary, getSessionSummary, type SessionSummary } from '@/lib/sessionSummary';
import { saveSessionFeel } from '@/lib/sessions';
import { kgToDisplay, useWeightUnit } from '@/lib/units';
import { formatDuration } from '@/lib/workoutLog';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Timing of the reveal, in ms. Kept short: the whole thing settles in about 3 seconds. */
const STATS_AT = 350;
const COUNT_MS = 900;
const FIRST_WIN_AT = 1300;
const WIN_GAP = 420;

function winIcon(kind: SessionWin['kind']): IconName {
  switch (kind) {
    case 'pb':
      return 'trophy';
    case 'routine':
      return 'ribbon';
    case 'welcome':
      return 'heart';
    case 'checkpoint':
      return 'flag';
    case 'first':
      return 'sparkles';
    case 'up':
      return 'trending-up';
  }
}

/** Counts from 0 to `target` after `delay` ms, easing out. Instant when motion is reduced. */
function useCountUp(target: number, delay: number, animate: boolean): number {
  const [value, setValue] = useState(animate ? 0 : target);
  useEffect(() => {
    if (!animate || target <= 0) {
      setValue(target);
      return;
    }
    let frame = 0;
    const startAt = Date.now() + delay;
    const tick = () => {
      const t = Math.min(1, Math.max(0, (Date.now() - startAt) / COUNT_MS));
      setValue(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, delay, animate]);
  return value;
}

function StatBlock({ value, label }: { value: string; label: string }) {
  const { colours } = useTheme();
  return (
    <View style={styles.stat}>
      <AppText variant="number" style={{ color: colours.ink }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
      <AppText variant="caption" style={{ color: colours.inkMuted }}>
        {label}
      </AppText>
    </View>
  );
}

export default function SessionCompleteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { colours, radius, spacing } = useTheme();
  const unit = useWeightUnit();
  const reduceMotion = useReducedMotion();
  const animate = !reduceMotion;
  const summary = useMemo<SessionSummary | null>(() => (id ? getSessionSummary(id) : null), [id]);
  const [feel, setFeel] = useState<SessionFeel | null>(null);
  const leaving = useRef(false);

  const wins = summary?.wins ?? [];
  const minutes = summary?.durationSeconds ? Math.max(1, Math.round(summary.durationSeconds / 60)) : 0;
  const shownMinutes = useCountUp(minutes, STATS_AT, animate);
  const shownSets = useCountUp(summary?.sets ?? 0, STATS_AT, animate);
  const shownVolume = useCountUp(summary ? kgToDisplay(summary.volumeKg, unit) : 0, STATS_AT, animate);
  const settledAt = FIRST_WIN_AT + Math.max(wins.length, 1) * WIN_GAP;

  // One haptic per win as it lands: a success tap for a PB or the routine, a light tick otherwise.
  useEffect(() => {
    if (!summary) return;
    const timers = wins.map((win, index) =>
      setTimeout(
        () => (win.kind === 'pb' || win.kind === 'routine' ? successTap() : selectionTap()),
        animate ? FIRST_WIN_AT + index * WIN_GAP : 0
      )
    );
    if (wins.length === 0) timers.push(setTimeout(successTap, animate ? STATS_AT : 0));
    return () => timers.forEach(clearTimeout);
    // Run once, when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function enter(delay: number) {
    return animate ? FadeInDown.delay(delay).duration(380) : undefined;
  }

  function done() {
    if (leaving.current) return;
    leaving.current = true;
    if (id) clearSessionSummary(id);
    if (summary?.finishedEnrolmentId) {
      router.replace({
        pathname: '/routines/complete',
        params: { enrolmentId: summary.finishedEnrolmentId },
      } as Href);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
    void maybeAskSessionReminders();
  }

  function chooseFeel(option: SessionFeel) {
    if (!id || feel) return;
    selectionTap();
    setFeel(option);
    void saveSessionFeel(id, option).catch(() => {});
  }

  async function share() {
    if (!summary) return;
    // Session name, time and sets only. Never weights, body data, life stage or period dates.
    const lines = [
      fillCopy(sessionCompleteCopy.share_message, {
        session_name: summary.dayName,
        duration: summary.durationSeconds ? formatDuration(summary.durationSeconds) : '',
        sets: summary.sets,
      }),
      ...summary.wins.filter((win) => win.kind === 'pb' || win.kind === 'routine').map((win) => win.text),
    ];
    const code = await ensureMyReferralCode().catch(() => null);
    if (code) lines.push(fillCopy(sessionCompleteCopy.share_link, { link: inviteLinkForCode(code) }));
    try {
      await Share.share({ message: lines.join('\n'), title: summary.dayName });
    } catch {
      showDialog(sessionCompleteCopy.share, sessionCompleteCopy.share_error);
    }
  }

  const volumeLabel = `${Math.round(shownVolume).toLocaleString('en-GB')} ${unit}`;
  const showVolume = (summary?.volumeKg ?? 0) > 0;
  const feelOptions = summary?.askFeel ? CHECKIN.feelOptions : [];

  return (
    <View style={[styles.screen, { backgroundColor: colours.bg }]}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.xl, paddingBottom: spacing.xl, paddingHorizontal: spacing.lg },
        ]}>
        <Animated.View
          entering={animate ? ZoomIn.springify().damping(11) : undefined}
          style={[styles.badge, { backgroundColor: colours.success }]}>
          <Ionicons name="checkmark" size={40} color={colours.onBrand} />
        </Animated.View>

        <Animated.View entering={enter(120)} style={styles.heading}>
          <AppText variant="eyebrow" style={{ color: colours.accent, textAlign: 'center' }}>
            {summary?.dayName ?? sessionCompleteCopy.eyebrow}
          </AppText>
          <AppText variant="displaySm" style={{ color: colours.ink, textAlign: 'center' }}>
            {summary?.title ?? sessionCompleteCopy.title}
          </AppText>
          {summary?.subtitle ? (
            <AppText variant="body" style={{ color: colours.inkMuted, textAlign: 'center' }}>
              {summary.subtitle}
            </AppText>
          ) : null}
        </Animated.View>

        {summary ? (
          <Animated.View
            entering={enter(STATS_AT - 100)}
            style={[styles.stats, { backgroundColor: colours.surface, borderRadius: radius.lg }]}>
            {minutes > 0 ? (
              <StatBlock
                value={`${Math.round(shownMinutes)} ${sessionCompleteCopy.minutes_unit}`}
                label={sessionCompleteCopy.stats.duration}
              />
            ) : null}
            <StatBlock value={String(Math.round(shownSets))} label={sessionCompleteCopy.stats.sets} />
            {showVolume ? <StatBlock value={volumeLabel} label={sessionCompleteCopy.stats.volume} /> : null}
          </Animated.View>
        ) : null}

        {summary ? (
          <View style={styles.wins}>
            <Animated.View entering={enter(FIRST_WIN_AT - 150)}>
              <AppText variant="title3" style={{ color: colours.ink }}>
                {sessionCompleteCopy.wins_title}
              </AppText>
            </Animated.View>
            {(wins.length > 0 ? wins : [{ kind: 'welcome' as const, text: sessionCompleteCopy.win_templates.fallback }]).map(
              (win, index) => {
                const highlight = win.kind === 'pb' || win.kind === 'routine';
                return (
                  <Animated.View
                    key={`${win.kind}-${index}`}
                    entering={enter(FIRST_WIN_AT + index * WIN_GAP)}
                    style={[
                      styles.win,
                      {
                        backgroundColor: highlight ? colours.accentSoft : colours.surface,
                        borderRadius: radius.md,
                      },
                    ]}>
                    <View
                      style={[
                        styles.winIcon,
                        { backgroundColor: highlight ? colours.accent : colours.brandSoft },
                      ]}>
                      <Ionicons
                        name={winIcon(win.kind)}
                        size={18}
                        color={highlight ? colours.onAccent : colours.brand}
                      />
                    </View>
                    <AppText variant="bodyStrong" style={[styles.flex, { color: colours.ink }]}>
                      {win.text}
                    </AppText>
                  </Animated.View>
                );
              }
            )}
          </View>
        ) : null}

        {feelOptions.length > 0 ? (
          <Animated.View
            entering={enter(settledAt)}
            style={[styles.card, { backgroundColor: colours.surface, borderRadius: radius.lg }]}>
            <AppText variant="bodyStrong" style={{ color: colours.ink }}>
              {CHECKIN.feelTitle}
            </AppText>
            {feel ? (
              <Animated.View entering={animate ? FadeIn.duration(250) : undefined}>
                <AppText variant="bodySm" style={{ color: colours.inkMuted }}>
                  {sessionCompleteCopy.feel_thanks}
                </AppText>
              </Animated.View>
            ) : (
              <>
                <AppText variant="bodySm" style={{ color: colours.inkMuted }}>
                  {CHECKIN.feelHelper}
                </AppText>
                <View style={styles.chips}>
                  {feelOptions.map((option) => (
                    <Chip
                      key={option.id}
                      label={option.label}
                      size="lg"
                      onPress={() => chooseFeel(option.id)}
                    />
                  ))}
                </View>
              </>
            )}
          </Animated.View>
        ) : null}

        {summary?.fuel ? (
          <Animated.View
            entering={enter(settledAt + 120)}
            style={[styles.card, { backgroundColor: colours.surface, borderRadius: radius.lg }]}>
            <AppText variant="eyebrow" style={{ color: colours.accent }}>
              {sessionCompleteCopy.fuel_title}
            </AppText>
            <AppText variant="bodyStrong" style={{ color: colours.ink }}>
              {summary.fuel.recipeTitle}
            </AppText>
            <AppText variant="bodySm" style={{ color: colours.inkMuted }}>
              {summary.fuel.copy}
            </AppText>
            <TextButton
              label={sessionCompleteCopy.see_recipe}
              onPress={() => summary.fuel && openRecipe(summary.fuel.recipeSlug)}
              style={styles.alignStart}
            />
          </Animated.View>
        ) : null}
      </ScrollView>

      <Animated.View
        entering={enter(summary ? settledAt : 300)}
        style={[
          styles.footer,
          {
            paddingBottom: Math.max(insets.bottom, spacing.md),
            paddingHorizontal: spacing.lg,
            borderTopColor: colours.border,
            backgroundColor: colours.bg,
          },
        ]}>
        <PrimaryButton label={sessionCompleteCopy.done} onPress={done} />
        {summary ? (
          <TextButton label={sessionCompleteCopy.share} onPress={() => void share()} />
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: 20, alignItems: 'stretch' },
  flex: { flex: 1 },
  badge: {
    alignSelf: 'center',
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: { gap: 6, alignItems: 'center' },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 18,
    paddingHorizontal: 12,
  },
  stat: { alignItems: 'center', gap: 2, flex: 1 },
  wins: { gap: 10 },
  win: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  winIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { padding: 16, gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  alignStart: { alignSelf: 'flex-start' },
  footer: { paddingTop: 12, gap: 4, borderTopWidth: StyleSheet.hairlineWidth },
});
