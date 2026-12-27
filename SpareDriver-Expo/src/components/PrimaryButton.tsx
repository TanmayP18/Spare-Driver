import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  StyleProp,
} from 'react-native';
import { AppText as Text } from './AppText';
import type { LucideIcon } from 'lucide-react-native';
import { theme } from '../theme';
import { useAppTheme } from '../context/ThemeContext';
import { GradientBackdrop } from './GradientSurface';

export type PrimaryButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'gold'
  | 'danger';

export type PrimaryButtonSize = 'md' | 'lg' | 'sm';

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  disabled?: boolean;
  /** Visual variant. Defaults to 'primary'. */
  variant?: PrimaryButtonVariant;
  /** Height preset. Defaults to 'md' (52dp). */
  size?: PrimaryButtonSize;
  /** Shows a spinner and blocks presses. */
  loading?: boolean;
  /** Optional leading lucide icon component. */
  icon?: LucideIcon;
  /** Stretch to the parent's width. Defaults to false (keeps legacy layout). */
  fullWidth?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

const HEIGHT: Record<PrimaryButtonSize, number> = { sm: 40, md: 52, lg: 56 };

/**
 * Layout keys belong on the animated wrapper (it is the flex child the caller
 * positions); visual keys stay on the pressable surface.
 */
const OUTER_KEYS = new Set([
  'flex',
  'flexGrow',
  'flexShrink',
  'flexBasis',
  'alignSelf',
  'margin',
  'marginTop',
  'marginBottom',
  'marginLeft',
  'marginRight',
  'marginHorizontal',
  'marginVertical',
  'marginStart',
  'marginEnd',
  'position',
  'top',
  'bottom',
  'left',
  'right',
  'zIndex',
  'width',
  'minWidth',
  'maxWidth',
]);

const splitLayoutStyle = (style: StyleProp<ViewStyle>) => {
  const flat = (StyleSheet.flatten(style) || {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  Object.keys(flat).forEach(key => {
    if (OUTER_KEYS.has(key)) {
      outer[key] = flat[key];
    } else {
      inner[key] = flat[key];
    }
  });
  if (outer.flex !== undefined || outer.flexGrow !== undefined) {
    inner.flexGrow = 1;
  }
  return { outer: outer as ViewStyle, inner: inner as ViewStyle };
};

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  title,
  onPress,
  style,
  textStyle,
  disabled = false,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  fullWidth = false,
  accessibilityLabel,
  testID,
}) => {
  const { colors } = useAppTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const inactive = disabled || loading;

  const animateTo = (toValue: number, duration: number) => {
    Animated.timing(scale, {
      toValue,
      duration,
      useNativeDriver: true,
    }).start();
  };

  let bg = colors.primary;
  let fg = colors.textOnPrimary;
  let borderColor = 'transparent';

  switch (variant) {
    case 'secondary':
      bg = colors.primarySoft;
      fg = colors.primarySoftText;
      break;
    case 'outline':
      bg = 'transparent';
      fg = colors.primarySoftText;
      borderColor = colors.borderStrong;
      break;
    case 'ghost':
      bg = 'transparent';
      fg = colors.primarySoftText;
      break;
    case 'gold':
      bg = colors.accent;
      fg = colors.textOnGold;
      break;
    case 'danger':
      bg = colors.danger;
      fg = colors.textOnDanger;
      break;
  }

  if (disabled && !loading) {
    if (variant === 'outline' || variant === 'ghost') {
      fg = colors.textMuted;
      borderColor = variant === 'outline' ? colors.border : 'transparent';
    } else {
      bg = colors.surfaceSunken;
      fg = colors.textSecondary;
    }
  }

  const fontSize = size === 'sm' ? 14 : 16;
  const { outer, inner } = splitLayoutStyle(style);
  // A caller that sets its own fill keeps it.
  const gradient =
    disabled || inner.backgroundColor
      ? null
      : variant === 'primary'
      ? 'primaryCta'
      : variant === 'gold'
      ? 'goldPartner'
      : null;

  return (
    <Animated.View
      style={[
        fullWidth && styles.fullWidth,
        outer,
        { transform: [{ scale }] },
      ]}
    >
      <Pressable
        onPress={onPress}
        disabled={inactive}
        onPressIn={() => animateTo(theme.motion.pressScale, theme.motion.pressInMs)}
        onPressOut={() => animateTo(1, theme.motion.pressOutMs)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityState={{ disabled: inactive, busy: loading }}
        testID={testID}
        style={[
          styles.button,
          {
            minHeight: HEIGHT[size],
            // Buttons sharing a row need the width for the label, or single words split in two.
            paddingHorizontal: outer.flex ? theme.spacing.sm + 4 : size === 'sm' ? theme.spacing.md : theme.spacing.lg,
            backgroundColor: bg,
            borderColor,
            borderWidth: variant === 'outline' ? 1.5 : 0,
          },
          inner,
        ]}
      >
        {gradient ? (
          <GradientBackdrop preset={gradient} style={{ borderRadius: inner.borderRadius ?? theme.radii.md }} />
        ) : null}
        {loading ? (
          <ActivityIndicator color={fg} size="small" />
        ) : (
          <View style={styles.row}>
            {Icon ? (
              <Icon
                size={size === 'sm' ? 16 : 20}
                color={fg}
                strokeWidth={2.25}
                style={styles.icon}
              />
            ) : null}
            <Text
              style={[styles.text, { color: fg, fontSize }, textStyle]}
            >
              {title}
            </Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  fullWidth: {
    alignSelf: 'stretch',
  },
  button: {
    paddingVertical: theme.spacing.sm + 4,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
  },
  icon: {
    marginRight: theme.spacing.sm,
    flexShrink: 0,
  },
  text: {
    fontWeight: '700',
    textAlign: 'center',
    flexShrink: 1,
    letterSpacing: 0.2,
  },
});
