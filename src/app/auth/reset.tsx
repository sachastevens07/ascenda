import * as Linking from 'expo-linking';
import { router, type Href } from 'expo-router';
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
import { completeSessionFromUrl, describeAuthLinkError } from '@/lib/emailAuth';
import { checkPassword, IOS_PASSWORD_RULES, passwordCopy, passwordError } from '@/lib/passwordRules';
import { supabase } from '@/lib/supabase';

/**
 * Opened from the reset-password email (1 December 2026). The link signs her in for this one
 * purpose; she then chooses a new password. The root layout skips the paywall, onboarding and
 * safety gates on this screen so nothing interrupts the reset.
 */
export default function ResetPasswordScreen() {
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
});
