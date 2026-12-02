import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput } from 'react-native';

import { AuthStep, authStepStyles } from '@/components/AuthStep';
import { AppText } from '@/components/ui';
import { colours, useTheme } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { describeCodeError, resendSignupEmail, verifySignupCode } from '@/lib/emailAuth';

/**
 * After "Create account" (or logging in before confirming), with Confirm email on in Supabase.
 * 2 December 2026: she types the code from the email here instead of tapping a link, so it
 * works wherever she reads her email. The "Confirm signup" template must include {{ .Token }}.
 */
export default function CheckInboxScreen() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const address = (Array.isArray(email) ? email[0] : email)?.trim() ?? '';
  const { type } = useTheme();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'check' | 'resend' | null>(null);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/sign-in' as Href);
  }

  async function check() {
    if (!address) {
      back();
      return;
    }
    if (!/^\d{6,10}$/.test(code)) {
      setMessage({ kind: 'error', text: 'Type the code from the email. It’s a row of numbers.' });
      return;
    }
    setBusy('check');
    setMessage(null);
    try {
      await verifySignupCode(address, code);
      track('email_verified', {});
      // Signed in now: the root layout takes her to onboarding or Home.
      router.replace('/' as Href);
    } catch (error) {
      if (__DEV__) console.warn('[email verify] failed:', error instanceof Error ? error.message : error);
      setMessage({ kind: 'error', text: describeCodeError(error) });
    } finally {
      setBusy(null);
    }
  }

  async function resend() {
    if (!address) {
      back();
      return;
    }
    setBusy('resend');
    setMessage(null);
    try {
      await resendSignupEmail(address);
      setCode('');
      setMessage({ kind: 'info', text: 'We’ve sent a new code. Use the newest email, and check junk if it isn’t there yet.' });
    } catch (error) {
      setMessage({ kind: 'error', text: describeCodeError(error) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <AuthStep
      title="Confirm your email"
      body={`We’ve sent a code to ${address || 'your email'}. Type it here to finish creating your account. You can open the email on any device.`}
      primaryLabel="Confirm email"
      onPrimary={() => void check()}
      busy={busy === 'check'}
      message={message}
      onBack={back}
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
