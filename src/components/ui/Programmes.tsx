import Ionicons from '@expo/vector-icons/Ionicons';
import { useId, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/constants/theme';
import { fillCopy, programmesCopy } from '@/lib/copy';

import { PhotoFill } from './Cards';
import { IconButton } from './IconButton';

export function OverlayImageCard({
  image,
  imageSlug,
  eyebrow,
  title,
  subtitle,
  chip,
  onPress,
  aspectRatio = 4 / 3,
  style,
}: {
  image?: ImageSourcePropType | null;
  imageSlug?: string | null;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  chip?: string;
  onPress: () => void;
  aspectRatio?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colours, radius, shadow } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        style,
        shadow,
        { backgroundColor: colours.surfaceMuted, borderRadius: radius.xl },
        pressed && styles.pressed,
      ]}>
      <View style={[styles.overlayCard, { borderRadius: radius.xl, backgroundColor: colours.surfaceMuted }]}>
        <View style={[styles.overlayPhoto, { aspectRatio }]}>
          <PhotoFill slug={imageSlug} source={imageSlug ? null : image} kind="people" label={title} />
          <View style={[styles.overlayFade, { backgroundColor: colours.overlay }]} />
          <View style={styles.overlayCopy}>
            {chip ? (
              <View style={[styles.chip, { backgroundColor: colours.surface, borderRadius: radius.full }]}>
                <AppText variant="eyebrow" style={{ color: colours.brand }}>
                  {chip}
                </AppText>
              </View>
            ) : null}
            {eyebrow ? (
              <AppText variant="eyebrow" style={{ color: colours.onAccent, marginTop: chip ? 8 : 0 }}>
                {eyebrow}
              </AppText>
            ) : null}
            <AppText variant="displaySm" style={{ color: colours.onAccent, marginTop: 6 }} numberOfLines={2}>
              {title}
            </AppText>
            {subtitle ? (
              <AppText variant="bodySm" style={{ color: colours.onAccent, marginTop: 4 }} numberOfLines={2}>
                {subtitle}
              </AppText>
            ) : null}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export function StyleTile({
  label,
  image,
  imageSlug,
  wide,
  onPress,
  style,
}: {
  label: string;
  image?: ImageSourcePropType | null;
  imageSlug?: string | null;
  wide?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colours, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [wide ? styles.styleWide : styles.styleHalf, style, pressed && styles.pressed]}>
      <View style={[styles.styleTile, { borderRadius: radius.lg, backgroundColor: colours.surfaceMuted }]}>
        <PhotoFill slug={imageSlug} source={imageSlug ? null : image} kind="people" label={label} />
        <BottomScrim />
        <AppText variant="title3" style={[styles.styleLabel, { color: '#FFFFFF' }]} numberOfLines={2}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

/**
 * Dark fade along the bottom of a photo tile so its white label reads on any photo
 * (29 November 2026). The old flat tint was effectively only about 16% dark.
 */
function BottomScrim() {
  const id = useId().replace(/:/g, '');
  return (
    <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 1 1" pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1A0F0B" stopOpacity="0" />
          <Stop offset="0.35" stopColor="#1A0F0B" stopOpacity="0.1" />
          <Stop offset="1" stopColor="#1A0F0B" stopOpacity="0.78" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="1" height="1" fill={`url(#${id})`} />
    </Svg>
  );
}

export function SingleSessionCard({
  title,
  minutes,
  image,
  imageSlug,
  onPress,
  onPlay,
  style,
}: {
  title: string;
  minutes: number;
  image?: ImageSourcePropType | null;
  imageSlug?: string | null;
  onPress: () => void;
  onPlay: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colours, radius, shadow } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        style,
        shadow,
        { backgroundColor: colours.surface, borderRadius: radius.lg },
        pressed && styles.pressed,
      ]}>
      <View style={[styles.single, { backgroundColor: colours.surface, borderRadius: radius.lg }]}>
        <View style={[styles.singlePhoto, { backgroundColor: colours.surfaceMuted }]}>
          <PhotoFill slug={imageSlug} source={imageSlug ? null : image} kind="people" label={title} />
          <View style={styles.playWrap}>
            <IconButton
              icon="play"
              variant="overlay"
              accessibilityLabel={fillCopy(programmesCopy.play_a11y, { session_name: title })}
              onPress={onPlay}
            />
          </View>
        </View>
        <View style={styles.singleBody}>
          <AppText variant="title3" style={{ color: colours.ink }} numberOfLines={2}>
            {title}
          </AppText>
          <AppText variant="caption" style={{ color: colours.inkMuted, marginTop: 4 }}>
            {minutes} min
          </AppText>
        </View>
      </View>
    </Pressable>
  );
}

export function BuildPlanButton({
  onPress,
  label,
  style,
}: {
  onPress: () => void;
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colours, radius } = useTheme();
  const title = label ?? programmesCopy.build_plan;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.build,
        { backgroundColor: colours.brandSoft, borderRadius: radius.full },
        pressed && styles.pressed,
        style,
      ]}>
      <Ionicons name="list-outline" size={18} color={colours.brand} />
      <AppText variant="bodyStrong" style={{ color: colours.brand }}>
        {title}
      </AppText>
    </Pressable>
  );
}

export function StyleGrid({ children }: { children: ReactNode }) {
  return <View style={styles.styleGrid}>{children}</View>;
}

const styles = StyleSheet.create({
  overlayCard: {
    overflow: 'hidden',
  },
  overlayPhoto: {
    width: '100%',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  overlayFade: {
    ...StyleSheet.absoluteFill,
    opacity: 0.45,
  },
  overlayCopy: {
    padding: 20,
  },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  fill: {
    width: '100%',
    height: '100%',
    ...StyleSheet.absoluteFill,
  },
  styleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  styleWide: {
    width: '100%',
  },
  // Every tile the same size (29 November 2026): no full-width first tile, and no stretching
  // a lone last tile across the row. 10 pt gap between two columns.
  styleHalf: {
    width: '48.5%',
  },
  styleTile: {
    height: 92,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  styleLabel: {
    padding: 12,
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  single: {
    overflow: 'hidden',
  },
  singlePhoto: {
    aspectRatio: 3 / 4,
    overflow: 'hidden',
  },
  playWrap: {
    position: 'absolute',
    right: 8,
    bottom: 8,
  },
  singleBody: {
    padding: 12,
  },
  build: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 52,
    paddingHorizontal: 20,
  },
  pressed: {
    opacity: 0.85,
  },
});
