import { useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useTheme } from '@/constants/theme';
import { referCopy } from '@/lib/copy';
import { applyInviteCode, hasUsedInvite, type ApplyInviteResult } from '@/lib/referrals';

const MESSAGES: Record<Exclude<ApplyInviteResult, 'saved'>, string> = {
  own_code: referCopy.own_code,
  unknown_code: referCopy.unknown_code,
  not_new: referCopy.not_new,
  already_claimed: referCopy.already_claimed,
  error: referCopy.enter_code_error,
};

/**
 * X6 "Have an invite code?" on the paywall. A friend who installed from the App Store (so the
 * invite link couldn't pass the code) types it here. Hidden once her account has an invite.
 */
export function InviteCodeEntry({ onSaved }: { onSaved?: () => void }) {
  const { colours, radius, spacing } = useTheme();
  const [hidden, setHidden] = useState(true);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => {
    let current = true;
    hasUsedInvite()
      .then((used) => {
        if (current) setHidden(used);
      })
      .catch(() => {
        if (current) setHidden(false);
      });
    return () => {
      current = false;
    };
  }, []);

  async function apply() {
    if (!code.trim() || busy) return;
    Keyboard.dismiss();
    setBusy(true);
    setMessage(null);
    try {
      const result = await applyInviteCode(code);
      if (result === 'saved') {
        setMessage({ text: referCopy.enter_code_saved, ok: true });
        setOpen(false);
        onSaved?.();
      } else {
        setMessage({ text: MESSAGES[result], ok: false });
      }
    } catch {
      setMessage({ text: referCopy.enter_code_error, ok: false });
    } finally {
      setBusy(false);
    }
  }

  if (hidden && !message?.ok) return null;

  return (
    <View style={{ alignItems: 'center', gap: spacing.sm, alignSelf: 'stretch' }}>
      {!open && !message?.ok ? (
        <Pressable onPress={() => setOpen(true)} accessibilityRole="button" hitSlop={8}>
          <AppText variant="bodySm" style={{ color: colours.inkMuted, textDecorationLine: 'underline' }}>
            {referCopy.enter_code_link}
          </AppText>
        </Pressable>
      ) : null}
      {open ? (
        <View style={[styles.row, { gap: spacing.sm }]}>
          <TextInput
            value={code}
            onChangeText={(value) => setCode(value.toUpperCase())}
            placeholder={referCopy.enter_code_placeholder}
            placeholderTextColor={colours.inkMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            autoFocus
            maxLength={12}
            returnKeyType="done"
            onSubmitEditing={() => void apply()}
            editable={!busy}
            accessibilityLabel={referCopy.enter_code_placeholder}
            style={[
              styles.input,
              {
                borderRadius: radius.md,
                borderColor: colours.border,
                backgroundColor: colours.surface,
                color: colours.ink,
              },
            ]}
          />
          <Pressable
            onPress={() => void apply()}
            disabled={busy || !code.trim()}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.apply,
              {
                borderRadius: radius.md,
                backgroundColor: colours.brand,
                opacity: busy || !code.trim() ? 0.5 : pressed ? 0.8 : 1,
              },
            ]}>
            {busy ? (
              <ActivityIndicator color={colours.onAccent} />
            ) : (
              <AppText variant="bodyStrong" style={{ color: colours.onAccent }}>
                {referCopy.enter_code_apply}
              </AppText>
            )}
          </Pressable>
        </View>
      ) : null}
      {message ? (
        <AppText
          variant="bodySm"
          style={{ color: message.ok ? colours.success : colours.inkMuted, textAlign: 'center' }}>
          {message.text}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  input: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    fontSize: 16,
    letterSpacing: 1,
  },
  apply: {
    minHeight: 48,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
