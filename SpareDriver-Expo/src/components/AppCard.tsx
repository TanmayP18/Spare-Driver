import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useAppTheme } from '../context/ThemeContext';
import { theme, makeShadow } from '../theme';
import { GradientBackdrop } from './GradientSurface';

export type AppCardVariant = 'elevated' | 'featured' | 'outlined' | 'tinted';

interface AppCardProps {
  children: React.ReactNode;
  variant?: AppCardVariant;
  /** When set the card becomes pressable with the 0.98 press scale. */
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  /** Inner padding. Default 'md' (16). */
  padding?: 'none' | 'sm' | 'md' | 'lg';
  /** Marks the card as the selected option (selector cards). */
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

const PAD = { none: 0, sm: 12, md: 16, lg: 20 } as const;

/**
 * The base surface for every grouped block of content.
 * - elevated: surface + level-1 shadow (default content card)
 * - featured: elevated, with the soft cardSubtle gradient (one or two key cards per screen)
 * - outlined: surface + subtle border, no shadow (lists, dense screens)
 * - tinted:   surfaceTinted, no border (highlight / info blocks)
 * Text inside should use textPrimary/textSecondary, which pass AA on all three.
 */
export const AppCard: React.FC<AppCardProps> = ({
  children,
  variant = 'elevated',
  onPress,
  onLongPress,
  disabled,
  padding = 'md',
  selected,
  style,
  accessibilityLabel,
  accessibilityHint,
  testID,
}) => {
  const { colors } = useAppTheme();
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (toValue: number, duration: number) =>
    Animated.timing(scale, {
      toValue,
      duration,
      useNativeDriver: true,
    }).start();

  const surface: ViewStyle =
    variant === 'tinted'
      ? { backgroundColor: colors.surfaceTinted, borderColor: 'transparent' }
      : variant === 'outlined'
      ? { backgroundColor: colors.surface, borderColor: colors.border }
      : {
          backgroundColor: colors.surface,
          borderColor: colors.borderSubtle,
          ...makeShadow(2, colors.shadow),
        };

  const selectedStyle: ViewStyle | null = selected
    ? { borderColor: colors.primary, borderWidth: 2 }
    : null;

  const body = [
    styles.base,
    { padding: PAD[padding] },
    surface,
    selectedStyle,
  ];

  const content = (
    <>
      {variant === 'featured' ? (
        <GradientBackdrop preset="cardSubtle" style={{ borderRadius: theme.radii.lg - 1 }} />
      ) : null}
      {children}
    </>
  );

  if (!onPress && !onLongPress) {
    return (
      <View style={[...body, style]} testID={testID}>
        {content}
      </View>
    );
  }

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        disabled={disabled}
        onPressIn={() => animateTo(theme.motion.pressScale, theme.motion.pressInMs)}
        onPressOut={() => animateTo(1, theme.motion.pressOutMs)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: !!disabled, selected: !!selected }}
        testID={testID}
        style={[...body, styles.fill, disabled && styles.disabled]}
      >
        {content}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: theme.radii.lg,
    borderWidth: 1,
  },
  fill: {
    flexGrow: 1,
  },
  disabled: {
    opacity: 0.55,
  },
});
