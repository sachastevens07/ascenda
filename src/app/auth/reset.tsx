import * as Linking from 'expo-linking';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PasswordChecklist } from '@/components/PasswordChecklist';
import { AppText } from '@/components/ui';
import { colours, useTheme } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { completeSessionFromUrl, describeAuthLinkError, sendPasswordReset, verifyResetCode } from '@/lib/emailAuth';
import { checkPassword, IOS_PASSWORD_RULES, passwordCopy, passwordError } from '@/lib/passwordRules';
import { supabase } from '@/lib/supabase';

/**
 * Choose a new password. Two ways in:
 * - code (2 December 2026, the normal way): the log-in screen sends the reset email and opens
 *   this screen with her email; she types the code from the email and her new password here.
 * - link (1 December 2026, older emails): the link signs her in, then she picks a password.
 * The root layout skips the paywall, onboarding and safety gates on this screen.
 */
export default function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const codeEmail = typeof params.email === 'string' ? params.email : '';
  if (codeEmail) return <ResetWithCode email={codeEmail} />;
  return <ResetFromLink />;
}

function describeCodeError(error: unknown): string {
  const message = error instanceof Error ? error.message : '';
  if (/expired|invalid|token|otp/i.test(message)) {
    return 'That code isn’t right or has expired. Check the newest email, or send a new code.';
  }
  if (/rate|seconds|too many/i.test(message)) return 'Please wait a minute before trying again.';
  return 'We couldn’t check that code just now. Please try again.';
}

function ResetWithCode({ email }: { email: string }) {
  const insets = useSafeAreaInsets();
  const { type } = useTheme();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<'save' | 'resend' | null>(null);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);

  async function save() {
    const digits = code.replace(/\s/g, '');
    if (!/^\d{6,10}$/.test(digits)) {
      setMessage({ kind: 'error', text: 'Type the code from the email. It’s a row of numbers.' });
      return;
    }
    const weak = passwordError(checkPassword(password, email));
    if (weak) {
      setMessage({ kind: 'error', text: weak });
      return;
    }
    setBusy('save');
    setMessage(null);
    try {
      await verifyResetCode(email, digits);
    } catch (error) {
      if (__DEV__) console.warn('[password reset] code failed:', error instanceof Error ? error.message : error);
      setBusy(null);
      setMessage({ kind: 'error', text: describeCodeError(error) });
      return;
    }
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(null);
    if (error) {
      setMessage({
        kind: 'error',
        text: /different from the old|same.*password/i.test(error.message)
          ? 'Choose a password you haven’t used for Evoluma before.'
          : passwordCopy.error,
      });
      return;
    }
    track('password_reset_completed', {});
    router.replace('/' as Href);
  }

  async function resend() {
    setBusy('resend');
    setMessage(null);
    try {
      await sendPasswordReset(email);
      setMessage({ kind: 'info', text: 'We’ve sent a new code. Use the newest email.' });
    } catch (error) {
      setMessage({
        kind: 'error',
        text:
          error instanceof Error && /rate|seconds|too many/i.test(error.message)
            ? 'Please wait a minute before asking for another code.'
            : 'We couldn’t send the email just now. Please try again.',
      });
    } finally {
      setBusy(null);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled">
        <AppText variant="display" style={styles.title}>Check your email</AppText>
        <AppText variant="body" style={styles.body}>
          {`If there’s an Evoluma account for ${email}, we’ve sent a code. Type it here with your new password. You can read the email on any device. If you signed up with Apple or Google, go back and use that button instead.`}
        </AppText>
        <TextInput
          style={[styles.input, type.bodyStrong, styles.codeInput]}
          value={code}
          onChangeText={(value) => setCode(value.replace(/[^\d]/g, '').slice(0, 10))}
          placeholder="Code from the email"
          placeholderTextColor={colours.textMuted}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          editable={busy === null}
          autoFocus
          accessibilityLabel="Code from the email"
        />
        <TextInput
          style={[styles.input, type.bodyStrong]}
          value={password}
          onChangeText={setPassword}
          placeholder={passwordCopy.placeholder}
          placeholderTextColor={colours.textMuted}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          passwordRules={IOS_PASSWORD_RULES}
          returnKeyType="done"
          onSubmitEditing={() => void save()}
          editable={busy === null}
          accessibilityLabel="New password"
        />
        <PasswordChecklist password={password} email={email} />
        {message ? (
          <AppText variant="bodySm" style={message.kind === 'error' ? styles.error : styles.info}>
            {message.text}
          </AppText>
        ) : null}
        <Pressable
          style={({ pressed }) => [styles.button, (pressed || busy !== null) && styles.pressed]}
          onPress={() => void save()}
          disabled={busy !== null}
          accessibilityRole="button">
          {busy === 'save' ? (
            <ActivityIndicator color={colours.surface} />
          ) : (
            <AppText variant="bodyStrong" style={styles.buttonText}>Save new password</AppText>
          )}
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.textButton, pressed && styles.pressed]}
          onPress={() => void resend()}
          disabled={busy !== null}
          accessibilityRole="button">
          <AppText variant="bodyStrong" style={styles.textButtonText}>
            {busy === 'resend' ? 'Sending…' : 'Send a new code'}
          </AppText>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.textButton, pressed && styles.pressed]}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/sign-in' as Href))}
          disabled={busy !== null}
          accessibilityRole="button">
          <AppText variant="bodySm" style={styles.muted}>Back to log in</AppText>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ResetFromLink() {
  const url = Linking.useURL();
  const insets = useSafeAreaInsets();
  const { type } = useTheme();
  const [ready, setReady] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    void (async () => {
      try {
        if (url) await completeSessionFromUrl(url);
        const { data } = await supabase.auth.getSession();
        if (!current) return;
        if (data.session) {
          setEmail(data.session.user.email ?? '');
          setReady(true);
        } else if (url) {
          setLinkError('This reset link is missing details. Open the newest email and try again.');
        }
      } catch (error) {
        if (current) setLinkError(describeAuthLinkError(error));
      }
    })();
    return () => {
      current = false;
    };
  }, [url]);

  useEffect(() => {
    if (ready || linkError) return;
    const timer = setTimeout(() => {
      setLinkError((value) => value ?? 'Opening the link took too long. Ask for a new reset email from the log-in screen.');
    }, 12000);
    return () => clearTimeout(timer);
  }, [ready, linkError]);

  async function save() {
    const weak = passwordError(checkPassword(password, email));
    if (weak) {
      setMessage(weak);
      return;
    }
    setBusy(true);
    setMessage(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setMessage(
        /different from the old|same.*password/i.test(error.message)
          ? 'Choose a password you haven’t used for Evoluma before.'
          : /password/i.test(error.message)
            ? passwordCopy.error
            : error.message
      );
      return;
    }
    track('password_reset_completed', {});
    router.replace('/' as Href);
  }

  if (linkError) {
    return (
      <View style={[styles.centre, { paddingTop: insets.top }]}>
        <AppText variant="title2" style={styles.title}>We couldn’t open that link</AppText>
        <AppText variant="body" style={styles.body}>{linkError}</AppText>
        <Pressable
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          onPress={() => router.replace('/sign-in' as Href)}
          accessibilityRole="button">
          <AppText variant="bodyStrong" style={styles.buttonText}>Back to log in</AppText>
        </Pressable>
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={styles.centre}>
        <ActivityIndicator color={colours.accent} size="large" />
        <AppText variant="body" style={styles.body}>Opening your reset link…</AppText>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled">
        <AppText variant="display" style={styles.title}>Choose a new password</AppText>
        <AppText variant="body" style={styles.body}>
          {email ? `For ${email}. ` : ''}You’ll use it next time you log in.
        </AppText>
        <TextInput
          style={[styles.input, type.bodyStrong]}
          value={password}
          onChangeText={setPassword}
          placeholder={passwordCopy.placeholder}
          placeholderTextColor={colours.textMuted}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          passwordRules={IOS_PASSWORD_RULES}
          returnKeyType="done"
          onSubmitEditing={() => void save()}
          editable={!busy}
          autoFocus
        />
        <PasswordChecklist password={password} email={email} />
        {message ? (
          <AppText variant="bodySm" style={styles.error}>{message}</AppText>
        ) : null}
        <Pressable
          style={({ pressed }) => [styles.button, (pressed || busy) && styles.pressed]}
          onPress={() => void save()}
          disabled={busy}
          accessibilityRole="button">
          {busy ? (
            <ActivityIndicator color={colours.surface} />
          ) : (
            <AppText variant="bodyStrong" style={styles.buttonText}>Save new password</AppText>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colours.background },
  container: { flexGrow: 1, paddingHorizontal: 24 },
  centre: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: colours.background },
  title: { color: colours.text },
  body: { color: colours.textMuted, marginTop: 12, marginBottom: 28 },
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
  error: { color: colours.accent, marginTop: 12 },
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
  codeInput: { letterSpacing: 4 },
  info: { color: colours.textMuted, marginTop: 12 },
  textButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  textButtonText: { color: colours.accent },
  muted: { color: colours.textMuted },
});
