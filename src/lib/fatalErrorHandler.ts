import { Alert } from 'react-native';

/**
 * Release builds only (TestFlight, App Store). React Native's default handler turns an uncaught
 * JavaScript error into a native abort, so the app just vanishes and the crash report doesn't say why.
 * Instead, show the error so it can be screenshotted and fixed, then let her close the app.
 * Imported first in the root layout so it's in place before anything else runs.
 */
type ErrorUtilsLike = {
  getGlobalHandler: () => (error: unknown, isFatal?: boolean) => void;
  setGlobalHandler: (handler: (error: unknown, isFatal?: boolean) => void) => void;
};

const errorUtils = (globalThis as { ErrorUtils?: ErrorUtilsLike }).ErrorUtils;

if (!__DEV__ && errorUtils?.getGlobalHandler && errorUtils.setGlobalHandler) {
  const original = errorUtils.getGlobalHandler();
  let shown = false;
  errorUtils.setGlobalHandler((error, isFatal) => {
    if (!isFatal) {
      original(error, isFatal);
      return;
    }
    if (shown) return;
    shown = true;
    const err = error as { name?: string; message?: string; stack?: string } | null;
    const message = `${err?.name ?? 'Error'}: ${err?.message ?? String(error)}`.slice(0, 400);
    const where = String(err?.stack ?? '')
      .split('\n')
      .slice(1, 4)
      .map((line) => line.trim())
      .join('\n')
      .slice(0, 300);
    try {
      Alert.alert(
        'Evoluma hit a problem',
        `Please take a screenshot and send it to hello@evoluma.app.\n\n${message}${where ? `\n\n${where}` : ''}`,
        [{ text: 'Close the app', onPress: () => original(error, isFatal) }],
        { cancelable: false }
      );
    } catch {
      original(error, isFatal);
    }
  });
}

export {};
