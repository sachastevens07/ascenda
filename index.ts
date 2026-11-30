// App entry. The fatal error handler loads before Expo Router evaluates any screen,
// so a start-up error in a release build shows a message instead of a silent crash.
import './src/lib/fatalErrorHandler';
import 'expo-router/entry';
