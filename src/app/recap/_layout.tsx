import { router, Stack } from 'expo-router';

import { IconButton } from '@/components/ui';
import { useTheme } from '@/constants/theme';

// The report is the first screen of its own stack, so iOS shows no back arrow: give it a close X
// (30 November 2026). With no history (opened from a link), close goes Home.
function closeRecap() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function RecapLayout() {
  const { colours } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        title: '',
        headerTintColor: colours.brand,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colours.bg },
      }}>
      <Stack.Screen
        name="[month]"
        options={{
          title: 'Month report',
          headerBackVisible: false,
          headerRight: () => (
            <IconButton icon="close" size={26} accessibilityLabel="Close report" onPress={closeRecap} />
          ),
        }}
      />
    </Stack>
  );
}
