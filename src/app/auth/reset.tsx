import * as Linking from 'expo-linking';
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AuthStep, authStepStyles } from '@/components/AuthStep';
import { PasswordChecklist } from '@/components/PasswordChecklist';
import { AppText } from '@/components/ui';
import { colours, useTheme } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { completeSessionFromUrl, describeAuthLinkError } from '@/lib/emailAuth';
import { checkPassword, IOS_PASSWORD_RULES, passwordCopy, passwordError } from '@/lib/passwordRules';
import { supabase } from '@/lib/supabase';

/**
 * Forgot password, step 3 of 3: choose a new password (2 December 2026).
 * She arrives signed in, either from the code screen (/auth/code) or from an older reset-link
 * email (the link signs her in here). The root layout skips the paywall, onboarding and safety
 * gates on the forgot-password screens so nothing interrupts the reset.
 */
export default function ResetPasswordScreen() {
  const url = Linking.useURL();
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
        if (data.session && !data.session.user.is_anonymous) {
          setEmail(data.session.user.email ?? '');
          setReady(true);
        } else if (url) {
          setLinkError('This reset link is missing details. Ask for a new code from the log-in screen.');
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
      setLinkError((value) => value ?? 'This took too long. Ask for a new code from the log-in screen.');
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
          : passwordCopy.error
      );
      return;
    }
    track('password_reset_completed', {});
    router.replace('/' as Href);
  }

  if (linkError) {
    return (
      <View style={styles.centre}>
        <AppText variant="title2" style={styles.title}>We couldn’t reset your password</AppText>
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
      </View>
    );
  }

  return (
    <AuthStep
      step={3}
      title="Choose a new password"
      body={`${email ? `For ${email}. ` : ''}You’ll use it next time you log in.`}
      primaryLabel="Save new password"
      onPrimary={() => void save()}
      busy={busy}
      message={message ? { kind: 'error', text: message } : null}>
      <TextInput
        style={[authStepStyles.input, type.bodyStrong]}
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
        accessibilityLabel="New password"
      />
      <PasswordChecklist password={password} email={email} />
    </AuthStep>
  );
}

const styles = StyleSheet.create({
  centre: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: colours.background },
  title: { color: colours.text },
  body: { color: colours.textMuted, marginTop: 12, marginBottom: 28 },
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
