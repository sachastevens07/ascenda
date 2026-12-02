import { useFonts } from 'expo-font';
import { Redirect, router, Stack, usePathname, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AcceptDisclaimerScreen } from '@/components/AcceptDisclaimerScreen';
import { DialogProvider } from '@/components/Dialog';
import { FuelSheetProvider } from '@/components/ui/Food';
import { FirstSessionDisclaimerProvider } from '@/components/FirstSessionDisclaimer';
import { AppText } from '@/components/ui/AppText';
import { fontAssets } from '@/constants/fonts';
import { ThemeProvider, useTheme } from '@/constants/theme';
import {
  identifyUser,
  resetAnalytics,
  startAnalytics,
} from '@/lib/analytics';
import { track } from '@/lib/analytics';
import { AuthProvider, useAuth } from '@/lib/auth';
import { DevToolsProvider, useDevTools } from '@/lib/devFlags';
import { needsDisclaimerAcceptance } from '@/lib/disclaimer';
import { ProfileProvider, getQuizAnswers, useProfile } from '@/lib/profile';
import { registerReminderAnalytics } from '@/lib/reminders';
import { isReferralPath, isUnlockedWithoutSubscription } from '@/lib/paywall';
import { claimPendingReferral } from '@/lib/referrals';
import { SubscriptionProvider, useSubscription } from '@/lib/subscription';
import { hydrateImages } from '@/lib/images';
import { hydrateDefaultRestSeconds } from '@/lib/restTimer';
import { SUPABASE_CONFIGURED, supabase } from '@/lib/supabase';
import { hydrateWeightUnit } from '@/lib/units';
import { WorkoutProvider } from '@/lib/workout';

SplashScreen.preventAutoHideAsync().catch(() => {});

function FontGate({ children }: { children: ReactNode }) {
  const [loaded, error] = useFonts(fontAssets);

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [loaded, error]);

  if (!loaded && !error) return null;
  return children;
}

function SetupProblemScreen() {
  return (
    <View style={setupStyles.screen}>
      <AppText variant="title2" style={setupStyles.title}>
        Setup problem
      </AppText>
      <AppText variant="body" style={setupStyles.body}>
        This build was made without its Supabase keys, so the app can't connect. Add the EXPO_PUBLIC_ variables on
        expo.dev for this build's environment, then make a new build.
      </AppText>
    </View>
  );
}

const setupStyles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', padding: 32, backgroundColor: '#F6F1EA' },
  title: { color: '#2C1810', marginBottom: 12 },
  body: { color: '#7A6A60' },
});

export default function RootLayout() {
  if (!SUPABASE_CONFIGURED) {
    return (
      <FontGate>
        <SetupProblemScreen />
      </FontGate>
    );
  }
  return (
    <FontGate>
      <ThemeProvider>
        <DevToolsProvider>
          <AuthProvider>
            <SubscriptionProvider>
              <AnalyticsBootstrap />
              <ProfileProvider>
                <ThemeCloudSync />
                <PrefsHydrate />
                <ThemedStatusBar />
                <WorkoutProvider>
                  <DialogProvider>
                    <FuelSheetProvider>
                      <FirstSessionDisclaimerProvider>
                        <RootNavigator />
                      </FirstSessionDisclaimerProvider>
                    </FuelSheetProvider>
                  </DialogProvider>
                </WorkoutProvider>
              </ProfileProvider>
            </SubscriptionProvider>
          </AuthProvider>
        </DevToolsProvider>
      </ThemeProvider>
    </FontGate>
  );
}

function AnalyticsBootstrap() {
  const { session, isLoading } = useAuth();
  const { status } = useSubscription();
  const hadUser = useRef(false);

  useEffect(() => {
    startAnalytics();
    return registerReminderAnalytics();
  }, []);

  useEffect(() => {
    if (isLoading) return;
    if (!session) {
      if (hadUser.current) resetAnalytics();
      hadUser.current = false;
      return;
    }
    hadUser.current = true;
    identifyUser(session.user.id, status);
  }, [session, isLoading, status]);

  return null;
}

function ThemedStatusBar() {
  const { scheme } = useTheme();
  return <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />;
}

function ThemeCloudSync() {
  const { profile, isLoading } = useProfile();
  const { hasHydrated, hasLocalPreference, setPreference } = useTheme();

  useEffect(() => {
    if (!hasHydrated || isLoading || hasLocalPreference) return;
    const remote = profile?.theme_preference;
    if (remote) setPreference(remote);
  }, [hasHydrated, hasLocalPreference, isLoading, profile?.theme_preference, setPreference]);

  return null;
}

function PrefsHydrate() {
  const { session } = useAuth();

  useEffect(() => {
    void hydrateWeightUnit();
    void hydrateDefaultRestSeconds();
    void hydrateImages();
    if (session) void claimPendingReferral();
  }, [session?.user.id]);

  return null;
}

function RootNavigator() {
  const { session, isLoading } = useAuth();
  const profile = useProfile();
  const subscription = useSubscription();
  const { colours } = useTheme();
  const pathname = usePathname();
  const isOnboarded =
    getQuizAnswers(profile.profile) !== null && !!profile.profile?.age_confirmed_at;
  // Mid password reset (from the email link): never interrupt it with a gate or the paywall.
  const resettingPassword = pathname === '/auth/reset' || pathname === '/auth/forgot' || pathname === '/auth/code';
  const needsDisclaimerGate = !resettingPassword && isOnboarded && needsDisclaimerAcceptance(profile.profile);

  // Browse mode (25 November 2026): without a subscription she can look around the main tabs,
  // but opening any content (a routine, session, exercise, article, recipe, Coach...) swaps
  // that screen for the paywall. Closing the paywall returns her to where she was browsing.
  const blockedContent =
    !!session &&
    isOnboarded &&
    !needsDisclaimerGate &&
    !subscription.isLoading &&
    !subscription.isPro &&
    !resettingPassword &&
    !isUnlockedWithoutSubscription(pathname);
  // 28 November 2026: the locked screen is covered (see the cover below) so its content never
  // flashes, then taken off the stack, and the paywall opens over the screen she came from.
  // It used to be swapped for the paywall with replace(), which showed the content first and
  // could leave the locked screen underneath: closing the paywall landed back on it, which
  // opened the paywall again, round and round until the app froze.
  const lastPaywallPath = useRef<string | null>(null);
  const paywallOpenedAt = useRef(0);
  useEffect(() => {
    if (!blockedContent) {
      lastPaywallPath.current = null;
      return;
    }
    if (lastPaywallPath.current === pathname) return;
    lastPaywallPath.current = pathname;
    if (router.canGoBack()) router.back();
    else router.replace('/' as Href);
    // Not cancelled on cleanup: going back changes the path, which re-runs this effect, and
    // cancelling there stopped the paywall from ever opening. One paywall per second at most.
    if (Date.now() - paywallOpenedAt.current < 1000) return;
    paywallOpenedAt.current = Date.now();
    track('paywall_viewed', { reason: 'content' });
    setTimeout(() => router.push({ pathname: '/paywall', params: { reason: 'general' } } as Href), 60);
  }, [blockedContent, pathname]);

  if (isLoading || (session && profile.isLoading)) {
    return <View style={[styles.blank, { backgroundColor: colours.bg }]} />;
  }

  // Signed out (sign out, account deleted, session expired): always land on sign-in. Without this the
  // stack falls back to whichever signed-out screen it finds first, which was the email-link screen
  // showing "We couldn't open that link".
  if (!session && !isSignedOutPath(pathname)) {
    return <Redirect href={'/sign-in' as Href} />;
  }

  if (session && profile.error) {
    return <ProfileError detail={profile.error} onRetry={profile.reload} />;
  }

  if (session && needsDisclaimerGate) {
    return <AcceptDisclaimerScreen />;
  }

  if (
    session &&
    !isOnboarded &&
    !resettingPassword &&
    pathname !== '/onboarding' &&
    pathname !== '/paywall' &&
    !LEGAL_PATHS.has(pathname) &&
    !isReferralPath(pathname)
  ) {
    return <Redirect href={'/onboarding' as Href} />;
  }

  return (
    <View style={styles.root}>
      <Stack screenOptions={{ headerShown: false, title: '', headerBackTitle: 'Back' }}>
        <Stack.Screen
          name="paywall"
          options={{
            presentation: 'fullScreenModal',
            gestureEnabled: true,
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="refer"
          options={{
            presentation: 'fullScreenModal',
            gestureEnabled: true,
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen name="r/[code]" />
        {/* Legal and safety pages: reachable from the paywall and onboarding before she's onboarded. */}
        <Stack.Screen
          name="safety"
          options={{
            headerShown: true,
            title: 'Safety and disclaimer',
            headerBackTitle: 'Back',
            headerTintColor: colours.brand,
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colours.bg },
          }}
        />
        <Stack.Screen
          name="terms"
          options={{
            headerShown: true,
            title: 'Terms of use',
            headerBackTitle: 'Back',
            headerTintColor: colours.brand,
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colours.bg },
          }}
        />
        <Stack.Screen
          name="privacy"
          options={{
            headerShown: true,
            title: 'Privacy policy',
            headerBackTitle: 'Back',
            headerTintColor: colours.brand,
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colours.bg },
          }}
        />
        <Stack.Protected guard={!!session && isOnboarded && !needsDisclaimerGate}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="library"
            options={{
              headerShown: true,
              title: '',
              headerBackTitle: 'Back',
              headerTintColor: colours.brand,
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colours.bg },
            }}
          />
          <Stack.Screen
            name="exercise/[id]"
            options={{
              headerShown: true,
              title: '',
              headerBackTitle: 'Back',
              headerTintColor: colours.brand,
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colours.bg },
            }}
          />
          <Stack.Screen
            name="session/[id]"
            options={{
              headerShown: true,
              title: '',
              headerBackTitle: 'Home',
              headerTintColor: colours.brand,
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colours.bg },
            }}
          />
          <Stack.Screen
            name="session-complete/[id]"
            options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }}
          />
          <Stack.Screen
            name="programme"
            options={{
              headerShown: true,
              title: '',
              headerBackTitle: 'Profile',
              headerTintColor: colours.brand,
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colours.bg },
            }}
          />
          <Stack.Screen name="workouts" options={{ headerShown: false }} />
          <Stack.Screen name="routines" options={{ headerShown: false }} />
          <Stack.Screen name="singles" options={{ headerShown: false }} />
          <Stack.Screen name="stretches" options={{ headerShown: false }} />
          <Stack.Screen name="cardio" options={{ headerShown: false }} />
          <Stack.Screen name="food" options={{ headerShown: false }} />
          <Stack.Screen
            name="cook-camera"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: '#000' },
            }}
          />
          <Stack.Screen name="machines" options={{ headerShown: false }} />
          <Stack.Screen name="paths" options={{ headerShown: false }} />
          <Stack.Screen name="challenges" options={{ headerShown: false }} />
          <Stack.Screen name="recap" options={{ headerShown: false }} />
          <Stack.Screen
            name="build-session"
            options={{
              headerShown: true,
              title: '',
              headerBackTitle: 'Back',
              headerTintColor: colours.brand,
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colours.bg },
            }}
          />
          <Stack.Screen
            name="ask"
            options={{
              headerShown: true,
              title: '',
              headerBackTitle: 'Back',
              headerTintColor: colours.brand,
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colours.bg },
            }}
          />
          <Stack.Screen
            name="coach"
            options={{
              headerShown: true,
              title: '',
              headerBackTitle: 'Back',
              headerTintColor: colours.brand,
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colours.bg },
              keyboardHandlingEnabled: false,
            }}
          />
          <Stack.Screen
            name="coach-preferences"
            options={{
              headerShown: true,
              title: '',
              headerBackTitle: 'Back',
              headerTintColor: colours.brand,
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colours.bg },
            }}
          />
          <Stack.Screen name="learn" options={{ headerShown: false }} />
          <Stack.Screen name="profile" options={{ headerShown: false }} />
          <Stack.Screen name="history" options={{ headerShown: false }} />
          <Stack.Screen
            name="photos-consent"
            options={{
              headerShown: true,
              title: '',
              headerBackTitle: 'Back',
              headerTintColor: colours.brand,
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colours.bg },
            }}
          />
          <Stack.Screen
            name="period-log-consent"
            options={{
              headerShown: true,
              title: '',
              headerBackTitle: 'Back',
              headerTintColor: colours.brand,
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colours.bg },
            }}
          />
          <Stack.Screen
            name="photo-credits"
            options={{
              headerShown: true,
              title: 'Photo credits',
              headerBackTitle: 'Back',
              headerTintColor: colours.brand,
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colours.bg },
            }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!!session && needsDisclaimerGate}>
          <Stack.Screen name="accept-disclaimer" />
        </Stack.Protected>
        <Stack.Protected guard={!!session && !needsDisclaimerGate}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="sign-in" />
          <Stack.Screen name="check-inbox" />
        </Stack.Protected>
        {/* Email links and Forgot password sign her in part-way through, so these screens must not
            disappear when the session appears (2 Dec 2026: that removed the reset screen mid-flow). */}
        <Stack.Screen name="auth" />
      </Stack>
      {/* Covers a locked screen for the moment it takes to remove it, so nothing shows. */}
      {blockedContent ? (
        <View pointerEvents="auto" style={[StyleSheet.absoluteFill, { backgroundColor: colours.bg }]} />
      ) : null}
    </View>
  );
}

/** Terms, privacy and safety are readable before onboarding is finished (paywall and onboarding links). */
const LEGAL_PATHS = new Set(['/terms', '/privacy', '/safety']);

/** Screens that make sense with no session: sign-in, the inbox check, email links and invite links. */
function isSignedOutPath(pathname: string): boolean {
  return (
    pathname === '/sign-in' ||
    pathname === '/check-inbox' ||
    pathname === '/auth' ||
    pathname.startsWith('/auth/') ||
    pathname === '/r' ||
    pathname.startsWith('/r/') ||
    LEGAL_PATHS.has(pathname)
  );
}

function ProfileError({ detail, onRetry }: { detail: string; onRetry: () => void }) {
  const { showDevTools } = useDevTools();
  const { colours, radius } = useTheme();
  return (
    <View style={[styles.error, { backgroundColor: colours.bg }]}>
      <AppText variant="title2" style={{ color: colours.ink }}>
        We couldn't load your profile
      </AppText>
      <AppText variant="body" style={{ color: colours.inkMuted, marginTop: 8, marginBottom: 24 }}>
        Check your connection and try again.
      </AppText>
      {showDevTools ? (
        <AppText variant="caption" style={{ color: colours.inkMuted, marginTop: -12, marginBottom: 24 }}>
          {detail}
        </AppText>
      ) : null}
      <Pressable
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: colours.brand, borderRadius: radius.full },
          pressed && styles.buttonPressed,
        ]}
        onPress={onRetry}
        accessibilityRole="button">
        <AppText variant="bodyStrong" style={{ color: colours.onBrand }}>
          Try again
        </AppText>
      </Pressable>
      <Pressable
        style={styles.link}
        onPress={() => supabase.auth.signOut()}
        accessibilityRole="button">
        <AppText variant="bodyStrong" style={{ color: colours.brand }}>
          Sign out
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  blank: {
    flex: 1,
  },
  error: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  button: {
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: {
    opacity: 0.8,
  },
  link: {
    alignItems: 'center',
    paddingVertical: 20,
  },
});
