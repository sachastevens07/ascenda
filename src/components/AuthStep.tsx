import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui';
import { colours } from '@/constants/theme';

/**
 * One step of "Forgot password" (2 December 2026): email, then code, then new password,
 * each on its own screen with the same layout. Also used for the sign-up code screen.
 */
export function AuthStep({
  step,
  totalSteps = 3,
  title,
  body,
  children,
  primaryLabel,
  onPrimary,
  busy = false,
  message,
  footer,
  onBack,
}: {
  /** Leave out for a single screen (no "Step X of Y" or progress bar). */
  step?: number;
  totalSteps?: number;
  title: string;
  body: string;
  children?: ReactNode;
  primaryLabel: string;
  onPrimary: () => void;
  busy?: boolean;
  message?: { kind: 'error' | 'info'; text: string } | null;
  footer?: ReactNode;
  onBack?: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          {onBack ? (
            <Pressable
              onPress={onBack}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Back"
              style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
              <Ionicons name="chevron-back" size={26} color={colours.text} />
            </Pressable>
          ) : (
            <View style={styles.back} />
          )}
          {step ? <AppText variant="bodySm" style={styles.muted}>{`Step ${step} of ${totalSteps}`}</AppText> : null}
          <View style={styles.back} />
        </View>
        {step ? (
          <View style={styles.progress}>
            {Array.from({ length: totalSteps }, (_, index) => (
              <View
                key={index}
                style={[styles.progressBar, { backgroundColor: index < step ? colours.accent : colours.border }]}
              />
            ))}
          </View>
        ) : (
          <View style={styles.noProgress} />
        )}

        <AppText variant="display" style={styles.title}>{title}</AppText>
        <AppText variant="body" style={styles.body}>{body}</AppText>
        {children}
        {message ? (
          <AppText variant="bodySm" style={message.kind === 'error' ? styles.error : styles.info}>
            {message.text}
          </AppText>
        ) : null}
        <Pressable
          style={({ pressed }) => [styles.button, (pressed || busy) && styles.pressed]}
          onPress={onPrimary}
          disabled={busy}
          accessibilityRole="button">
          {busy ? (
            <ActivityIndicator color={colours.surface} />
          ) : (
            <AppText variant="bodyStrong" style={styles.buttonText}>{primaryLabel}</AppText>
          )}
        </Pressable>
        {footer}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export const authStepStyles = StyleSheet.create({
  input: {
    minHeight: 56,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colours.border,
    backgroundColor: colours.surface,
    color: colours.text,
    marginBottom: 12,
  },
  textButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  textButtonText: { color: colours.accent },
});

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colours.background },
  container: { flexGrow: 1, paddingHorizontal: 24 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  back: { width: 44, height: 44, justifyContent: 'center' },
  progress: { flexDirection: 'row', gap: 6, marginTop: 8, marginBottom: 32 },
  progressBar: { flex: 1, height: 4, borderRadius: 2 },
  noProgress: { height: 24 },
  title: { color: colours.text },
  body: { color: colours.textMuted, marginTop: 12, marginBottom: 28 },
  muted: { color: colours.textMuted },
  error: { color: colours.accent, marginTop: 4 },
  info: { color: colours.textMuted, marginTop: 4 },
  button: {
    minHeight: 56,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.accent,
    marginTop: 24,
  },
  pressed: { opacity: 0.8 },
  buttonText: { color: colours.surface },
});
