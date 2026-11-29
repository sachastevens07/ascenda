import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/constants/theme';
import { checkPassword, passwordCopy } from '@/lib/passwordRules';

/** Live ticks under a new-password field. Hidden until she starts typing. */
export function PasswordChecklist({ password, email }: { password: string; email?: string }) {
  const { colours } = useTheme();
  if (!password) return null;
  const check = checkPassword(password, email);
  const rows: [boolean, string][] = [
    [check.length, passwordCopy.length],
    [check.upperLower, passwordCopy.upper_lower],
    [check.number, passwordCopy.number],
    [check.notCommon, passwordCopy.not_common],
  ];
  return (
    <View style={{ gap: 4, marginTop: -6, marginBottom: 12 }} accessibilityLiveRegion="polite">
      {rows.map(([met, label]) => (
        <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Ionicons
            name={met ? 'checkmark-circle' : 'ellipse-outline'}
            size={16}
            color={met ? colours.success : colours.inkMuted}
          />
          <AppText variant="bodySm" style={{ color: met ? colours.ink : colours.inkMuted }}>
            {label}
          </AppText>
        </View>
      ))}
    </View>
  );
}
