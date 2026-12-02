import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { TextInput } from 'react-native';

import { AuthStep, authStepStyles } from '@/components/AuthStep';
import { colours, useTheme } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { sendPasswordReset } from '@/lib/emailAuth';

/** Forgot password, step 1 of 3: her email. The next screen never says whether an account exists. */
export default function ForgotPasswordScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const { type } = useTheme();
  const [email, setEmail] = useState(typeof params.email === 'string' ? params.email : '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);

  async function send() {
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setMessage({ kind: 'error', text: 'Type the email you use for Evoluma.' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await sendPasswordReset(trimmed);
      track('password_reset_requested', {});
      router.push({ pathname: '/auth/code', params: { email: trimmed } } as Href);
    } catch (error) {
      // Shows Supabase's real reason in the dev server terminal (e.g. SMTP not set up).
      if (__DEV__) console.warn('[password reset] failed:', error instanceof Error ? error.message : error);
      setMessage({
        kind: 'error',
        text:
          error instanceof Error && /rate|seconds|too many/i.test(error.message)
            ? 'Please wait a minute before asking for another email.'
            : 'We couldn’t send the email just now. Please try again.',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthStep
      step={1}
      title="Forgot your password?"
      body="Type the email you use for Evoluma and we’ll send you a code to reset your password."
      primaryLabel="Send code"
      onPrimary={() => void send()}
      busy={busy}
      message={message}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/sign-in' as Href))}>
      <TextInput
        style={[authStepStyles.input, type.bodyStrong]}
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        placeholderTextColor={colours.textMuted}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={() => void send()}
        editable={!busy}
        autoFocus
        accessibilityLabel="Email"
      />
    </AuthStep>
  );
}
