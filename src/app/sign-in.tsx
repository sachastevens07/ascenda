import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar } from 'expo-status-bar';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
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
import { SocialSignInButtons } from '@/components/SocialSignInButtons';
import { WelcomeCarousel } from '@/components/WelcomeCarousel';
import { AppText } from '@/components/ui';
import { colours, useTheme } from '@/constants/theme';
import { welcomeCopy } from '@/lib/copy';
import { signInWithApple, type AppleResult } from '@/lib/appleAuth';
import { checkPassword, IOS_PASSWORD_RULES, passwordCopy, passwordError } from '@/lib/passwordRules';
import { signInWithGoogle } from '@/lib/googleAuth';
import { track } from '@/lib/analytics';
import { authRedirectUrl, isEmailNotConfirmed, sendPasswordReset } from '@/lib/emailAuth';
import { supabase } from '@/lib/supabase';

type Mode = 'welcome' | 'sign-in' | 'sign-up';

type Message = { kind: 'error' | 'info'; text: string };


export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const { type } = useTheme();
  const [mode, setMode] = useState<Mode>('welcome');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  /** Asked before an account exists, so nothing is stored about anyone under the minimum age. */
  // The yes/no age screen was removed on 27 November 2026: the age-range question in onboarding
  // (Under 16 is blocked since 29 November 2026) and the safety tick ("I'm 16 or over") cover it.
  const [ageAnswer, setAgeAnswer] = useState<'adult' | 'under-16' | null>('adult');

  const isSignUp = mode === 'sign-up';

  async function handleSubmit() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setMessage({ kind: 'error', text: 'Please enter your email and password.' });
      return;
    }
    const weak = isSignUp ? passwordError(checkPassword(password, trimmedEmail)) : null;
    if (weak) {
      setMessage({ kind: 'error', text: weak });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: { data: { age_confirmed: true }, emailRedirectTo: authRedirectUrl() },
      });
      if (error) {
        setMessage({
          kind: 'error',
          text: /password/i.test(error.message) ? passwordCopy.error : error.message,
        });
      } else if (!data.session) {
        router.replace({ pathname: '/check-inbox', params: { email: trimmedEmail } } as Href);
        setIsSubmitting(false);
        return;
      } else {
        router.replace('/onboarding' as Href);
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: trimmedEmail, password });
      if (error) {
        if (isEmailNotConfirmed(error)) {
          router.replace({ pathname: '/check-inbox', params: { email: trimmedEmail } } as Href);
          setIsSubmitting(false);
          return;
        }
        setMessage({
          kind: 'error',
          text:
            error.message === 'Invalid login credentials'
              ? "That email and password don't match. Have another go."
              : error.message,
        });
      }
    }

    setIsSubmitting(false);
  }

  /** Emails a reset link. The message never says whether an account exists for that email. */
  async function handleForgotPassword() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setMessage({ kind: 'error', text: 'Type your email above, then tap Forgot password.' });
      return;
    }
    setIsSubmitting(true);
    setMessage(null);
    try {
      await sendPasswordReset(trimmedEmail);
      track('password_reset_requested', {});
      setMessage({
        kind: 'info',
        text: `If there's an Evoluma account for ${trimmedEmail}, we've sent a link to reset your password. Open it on this phone. If you signed up with Apple or Google, use that button instead.`,
      });
    } catch (error) {
      // Shows Supabase's real reason in the dev server terminal (e.g. SMTP not set up, address not authorised).
      if (__DEV__) console.warn('[password reset] failed:', error instanceof Error ? error.message : error);
      const text = error instanceof Error && /rate|seconds|too many/i.test(error.message)
        ? 'Please wait a minute before asking for another email.'
        : "We couldn't send the email just now. Please try again.";
      setMessage({ kind: 'error', text });
    } finally {
      setIsSubmitting(false);
    }
  }

  /** Log in (or create an account) with Apple or Google. The layout routes her on once the session exists. */
  async function handleSocial(provider: 'apple' | 'google') {
    setIsSubmitting(true);
    setMessage(null);
    const result: AppleResult = provider === 'apple' ? await signInWithApple() : await signInWithGoogle();
    setIsSubmitting(false);
    if (result.status === 'ok') {
      track('social_sign_in', { provider, from: mode });
      return;
    }
    if (result.status === 'error') {
      setMessage({
        kind: 'error',
        text: provider === 'apple' ? welcomeCopy.apple_error : welcomeCopy.google_error,
      });
    }
  }

  function switchMode() {
    setMode(isSignUp ? 'sign-in' : 'sign-up');
    setMessage(null);
    if (ageAnswer === 'under-16') setAgeAnswer('adult');
  }

  /**
   * Onboarding before the account (27 November 2026): start an anonymous session so her answers can be
   * saved as she goes. She adds her email and password on "Save your plan", after the plan reveal.
   * If anonymous sign-ins are switched off in Supabase, fall back to creating the account first.
   */
  async function startWithoutAccount() {
    setIsSubmitting(true);
    setMessage(null);
    const { error } = await supabase.auth.signInAnonymously({ options: { data: { age_confirmed: true } } });
    setIsSubmitting(false);
    if (error) {
      // Anonymous sign-ins are off: fall back to creating the account first.
      setAgeAnswer('adult');
      setMode('sign-up');
      return;
    }
    router.replace('/onboarding' as Href);
  }

  function backToWelcome() {
    setMode('welcome');
    setMessage(null);
    setAgeAnswer('adult');
  }

  const backButton = (
    <Pressable
      onPress={backToWelcome}
      accessibilityRole="button"
      accessibilityLabel={welcomeCopy.back}
      hitSlop={10}
      style={[styles.back, { top: insets.top + 8 }]}>
      <Ionicons name="chevron-back" size={26} color={colours.text} />
    </Pressable>
  );

  if (mode === 'welcome') {
    return (
      <>
        <StatusBar style="light" />
        <WelcomeCarousel
          onGetStarted={() => {
            setMessage(null);
            if (!isSubmitting) void startWithoutAccount();
          }}
          onLogIn={() => {
            setMessage(null);
            setMode('sign-in');
          }}
        />
      </>
    );
  }

  if (isSignUp && ageAnswer !== 'adult') {
    return (
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 },
        ]}>
        {ageAnswer === 'under-16' ? (
          <>
            <AppText variant="display" style={styles.title}>Thanks for stopping by</AppText>
            <AppText variant="body" style={styles.subtitle}>
              Evoluma is for people aged 16 and over, so we can’t create an account for you yet. We
              haven’t saved anything about you. We’d love to train with you when you’re 16.
            </AppText>
          </>
        ) : (
          <>
            <AppText variant="display" style={styles.title}>Create your account</AppText>
            <AppText variant="body" style={styles.subtitle}>First, are you 16 or over?</AppText>
            <Pressable
              style={({ pressed }) => [styles.button, (pressed || isSubmitting) && styles.buttonPressed]}
              onPress={() => void startWithoutAccount()}
              disabled={isSubmitting}
              accessibilityRole="button">
              {isSubmitting ? (
                <ActivityIndicator color={colours.surface} />
              ) : (
                <AppText variant="bodyStrong" style={styles.buttonText}>Yes, I’m 16 or over</AppText>
              )}
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.outlineButton, pressed && styles.buttonPressed]}
              onPress={() => setAgeAnswer('under-16')}
              accessibilityRole="button">
              <AppText variant="bodyStrong" style={styles.outlineButtonText}>No, I’m under 16</AppText>
            </Pressable>
          </>
        )}
        <Pressable onPress={switchMode} style={styles.switch} accessibilityRole="button">
          <AppText variant="bodyStrong" style={styles.switchText}>Already have an account? Sign in</AppText>
        </Pressable>
        {backButton}
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled">
        <AppText variant="display" style={styles.title}>{isSignUp ? 'Create your account' : 'Welcome back'}</AppText>
        <AppText variant="body" style={styles.subtitle}>Walk in with a plan. Leave stronger.</AppText>

        <SocialSignInButtons
          kind={isSignUp ? 'continue' : 'sign-in'}
          onApple={() => void handleSocial('apple')}
          onGoogle={() => void handleSocial('google')}
          disabled={isSubmitting}
          dividerLabel={welcomeCopy.or_email}
        />

        <View style={styles.field}>
          <AppText variant="bodySm" style={styles.label}>Email</AppText>
          <TextInput
            style={[styles.input, type.bodyStrong, { fontVariant: ['tabular-nums'] }]}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={colours.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="next"
            editable={!isSubmitting}
          />
        </View>

        <View style={styles.field}>
          <AppText variant="bodySm" style={styles.label}>Password</AppText>
          <TextInput
            style={[styles.input, type.bodyStrong, { fontVariant: ['tabular-nums'] }]}
            value={password}
            onChangeText={setPassword}
            placeholder={isSignUp ? passwordCopy.placeholder : 'Your password'}
            placeholderTextColor={colours.textMuted}
            secureTextEntry
            autoCapitalize="none"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            textContentType={isSignUp ? 'newPassword' : 'password'}
            passwordRules={isSignUp ? IOS_PASSWORD_RULES : undefined}
            returnKeyType="go"
            onSubmitEditing={handleSubmit}
            editable={!isSubmitting}
          />
          {isSignUp ? (
            <PasswordChecklist password={password} email={email} />
          ) : (
            <Pressable
              onPress={() => void handleForgotPassword()}
              disabled={isSubmitting}
              style={styles.forgot}
              accessibilityRole="button"
              hitSlop={8}>
              <AppText variant="bodySm" style={styles.forgotText}>Forgot password?</AppText>
            </Pressable>
          )}
        </View>

        {message && (
          <AppText variant="bodySm" style={[styles.message, message.kind === 'error' && styles.messageError]}>
            {message.text}
          </AppText>
        )}

        <Pressable
          style={({ pressed }) => [styles.button, (pressed || isSubmitting) && styles.buttonPressed]}
          onPress={handleSubmit}
          disabled={isSubmitting}
          accessibilityRole="button">
          {isSubmitting ? (
            <ActivityIndicator color={colours.surface} />
          ) : (
            <AppText variant="bodyStrong" style={styles.buttonText}>{isSignUp ? 'Create account' : 'Sign in'}</AppText>
          )}
        </Pressable>

        <Pressable onPress={switchMode} style={styles.switch} accessibilityRole="button">
          <AppText variant="bodyStrong" style={styles.switchText}>
            {isSignUp ? 'Already have an account? Sign in' : 'New here? Create an account'}
          </AppText>
        </Pressable>
      </ScrollView>
      {backButton}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colours.background,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  title: {
    color: colours.text,
  },
  subtitle: {
    color: colours.textMuted,
    marginTop: 8,
    marginBottom: 36,
  },
  field: {
    marginBottom: 20,
  },
  forgot: {
    alignSelf: 'flex-end',
    marginTop: 10,
  },
  forgotText: {
    color: colours.accent,
  },
  label: {
    color: colours.text,
    marginBottom: 8,
  },
  input: {
    minHeight: 56,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colours.border,
    backgroundColor: colours.surface,
    color: colours.text,
  },
  message: {
    color: colours.text,
    marginBottom: 16,
  },
  messageError: {
    color: colours.accent,
  },
  button: {
    minHeight: 56,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.accent,
    marginTop: 8,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  outlineButton: {
    minHeight: 56,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colours.accent,
    backgroundColor: colours.surface,
    marginTop: 12,
  },
  outlineButtonText: {
    color: colours.accent,
  },
  buttonText: {
    color: colours.surface,
  },
  back: {
    position: 'absolute',
    left: 16,
    width: 40,
    height: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  switch: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  switchText: {
    color: colours.accent,
  },
});
