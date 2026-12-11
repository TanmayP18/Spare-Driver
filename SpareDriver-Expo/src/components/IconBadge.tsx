import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import type { ColorPalette } from '../theme';

export type IconBadgeTone =
  | 'primary'
  | 'accent'
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'
  | 'neutral';

export type IconBadgeSize = 'sm' | 'md' | 'lg';

interface IconBadgeProps {
  icon: LucideIcon;
  tone?: IconBadgeTone;
  size?: IconBadgeSize;
  /** circle for avatars / list leading icons, rounded for tiles. */
  shape?: 'circle' | 'rounded';
  /** solid uses the filled token + its textOn* pair; soft uses the tinted pair. */
  solid?: boolean;
  style?: StyleProp<ViewStyle>;
}

const BOX: Record<IconBadgeSize, number> = { sm: 32, md: 40, lg: 48 };
const GLYPH: Record<IconBadgeSize, number> = { sm: 16, md: 20, lg: 24 };

/** Every tone resolves to an explicit background/foreground pair from the palette. */
export const resolveTone = (
  colors: ColorPalette,
  tone: IconBadgeTone,
  solid: boolean,
): { bg: string; fg: string } => {
  if (solid) {
    switch (tone) {
      case 'accent':
        return { bg: colors.accent, fg: colors.textOnAccent };
      case 'success':
        return { bg: colors.success, fg: colors.textOnSuccess };
      case 'danger':
        return { bg: colors.danger, fg: colors.textOnDanger };
      case 'warning':
        return { bg: colors.warning, fg: colors.textOnWarning };
      case 'neutral':
        return { bg: colors.neutralSoft, fg: colors.neutralSoftText };
      case 'info':
      case 'primary':
      default:
        return { bg: colors.primary, fg: colors.textOnPrimary };
    }
  }
  switch (tone) {
    case 'accent':
      return { bg: colors.accentSoft, fg: colors.accentSoftText };
    case 'success':
      return { bg: colors.successSoft, fg: colors.successSoftText };
    case 'danger':
      return { bg: colors.dangerSoft, fg: colors.dangerSoftText };
    case 'warning':
      return { bg: colors.warningSoft, fg: colors.warningSoftText };
    case 'info':
      return { bg: colors.infoSoft, fg: colors.infoSoftText };
    case 'neutral':
      return { bg: colors.neutralSoft, fg: colors.neutralSoftText };
    case 'primary':
    default:
      return { bg: colors.primarySoft, fg: colors.primarySoftText };
  }
};

export const IconBadge: React.FC<IconBadgeProps> = ({
  icon: Icon,
  tone = 'primary',
  size = 'md',
  shape = 'rounded',
  solid = false,
  style,
}) => {
  const { colors } = useAppTheme();
  const { bg, fg } = resolveTone(colors, tone, solid);
  const box = BOX[size];

  return (
    <View
      style={[
        styles.base,
        {
          width: box,
          height: box,
          borderRadius: shape === 'circle' ? box / 2 : Math.round(box * 0.3),
          backgroundColor: bg,
        },
        style,
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Icon size={GLYPH[size]} color={fg} strokeWidth={2.1} />
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
