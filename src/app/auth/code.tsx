import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput } from 'react-native';

import { AuthStep, authStepStyles } from '@/components/AuthStep';
import { AppText } from '@/components/ui';
import { colours, useTheme } from '@/constants/theme';
import { sendPasswordReset, verifyResetCode } from '@/lib/emailAuth';

function describeCodeError(error: unknown): string {
  const message = error instanceof Error ? error.message : '';
  if (/rate|seconds|too many/i.test(message)) return 'Please wait a minute before trying again.';
  if (/expired|invalid|token|otp/i.test(message)) {
    return 'That code isn’t right or has expired. Check the newest email, or send a new code.';
  }
  return 'We couldn’t check that code just now. Please try again.';
}

/** Forgot password, step 2 of 3: the code from the email. A correct code signs her in for the reset. */
export default function ResetCodeScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const email = typeof params.email === 'string' ? params.email : '';
  const { type } = useTheme();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'check' | 'resend' | null>(null);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);

  async function check() {
    if (!email) {
      router.replace('/auth/forgot' as Href);
      return;
    }
    if (!/^\d{6,10}$/.test(code)) {
      setMessage({ kind: 'error', text: 'Type the code from the email. It’s a row of numbers.' });
      return;
    }
    setBusy('check');
    setMessage(null);
    try {
      await verifyResetCode(email, code);
      // Signed in now, so she can't come back to this step.
      router.replace('/auth/reset' as Href);
    } catch (error) {
      if (__DEV__) console.warn('[password reset] code failed:', error instanceof Error ? error.message : error);
      setMessage({ kind: 'error', text: describeCodeError(error) });
    } finally {
      setBusy(null);
    }
  }

  async function resend() {
    setBusy('resend');
    setMessage(null);
    try {
      await sendPasswordReset(email);
      setCode('');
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
    <AuthStep
      step={2}
      title="Enter your code"
      body={`If there’s an Evoluma account for ${email}, we’ve emailed it a code. You can open the email on any device. If you signed up with Apple or Google, go back to log in and use that button instead.`}
      primaryLabel="Continue"
      onPrimary={() => void check()}
      busy={busy === 'check'}
      message={message}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/auth/forgot' as Href))}
      footer={
        <Pressable
          style={authStepStyles.textButton}
          onPress={() => void resend()}
          disabled={busy !== null}
          accessibilityRole="button">
          <AppText variant="bodyStrong" style={authStepStyles.textButtonText}>
            {busy === 'resend' ? 'Sending…' : 'Send a new code'}
          </AppText>
        </Pressable>
      }>
      <TextInput
        style={[authStepStyles.input, type.title2, { letterSpacing: 6, textAlign: 'center' }]}
        value={code}
        onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 10))}
        placeholder="Code"
        placeholderTextColor={colours.textMuted}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        returnKeyType="done"
        onSubmitEditing={() => void check()}
        editable={busy === null}
        autoFocus
        accessibilityLabel="Code from the email"
      />
    </AuthStep>
  );
}
