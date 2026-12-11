import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { CarFront } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';

interface LogoProps {
  size?: 'small' | 'medium' | 'large';
  /** Overrides the mark tile and wordmark color. */
  color?: string;
  vertical?: boolean;
  /** Render for a dark/navy hero: light wordmark, amber mark. */
  onDark?: boolean;
  style?: ViewStyle;
}

const SIZES = {
  small: { tile: 32, icon: 18, text: 16, radius: 9, dot: 7 },
  medium: { tile: 44, icon: 24, text: 22, radius: 12, dot: 9 },
  large: { tile: 64, icon: 34, text: 28, radius: 18, dot: 12 },
} as const;

export const Logo: React.FC<LogoProps> = ({
  size = 'medium',
  color,
  vertical = false,
  onDark = false,
  style,
}) => {
  const { colors, isDark } = useAppTheme();
  const s = SIZES[size];

  // Mark: amber tile on dark heroes, navy (primary) tile elsewhere.
  const tileBg = color || (onDark ? colors.accent : colors.primary);
  const iconColor = color
    ? colors.textOnPrimary
    : onDark
      ? colors.textOnAccent
      : colors.textOnPrimary;
  const dotColor = onDark ? colors.textOnAccent : colors.accent;

  const wordColor =
    color ||
    (onDark
      ? isDark
        ? colors.textPrimary
        : colors.textOnPrimary
      : isDark
        ? colors.textPrimary
        : colors.primary);
  // Amber second word only on dark heroes, where it has enough contrast.
  const accentWordColor = !color && onDark ? colors.accent : wordColor;

  return (
    <View
      style={[styles.container, vertical && styles.vertical, style]}
      accessibilityRole="image"
      accessibilityLabel="Spare Driver"
    >
      <View
        style={[
          styles.tile,
          {
            width: s.tile,
            height: s.tile,
            borderRadius: s.radius,
            backgroundColor: tileBg,
          },
        ]}
      >
        <CarFront size={s.icon} color={iconColor} strokeWidth={2.2} />
        <View
          style={[
            styles.dot,
            {
              width: s.dot,
              height: s.dot,
              borderRadius: s.dot / 2,
              backgroundColor: dotColor,
              borderColor: tileBg,
            },
          ]}
        />
      </View>
      <Text
        style={[
          styles.word,
          { fontSize: s.text, color: wordColor },
          vertical ? styles.wordVertical : styles.wordHorizontal,
        ]}
        numberOfLines={1}
      >
        Spare<Text style={{ color: accentWordColor }}> Driver</Text>
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vertical: {
    flexDirection: 'column',
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: -2,
    right: -2,
    borderWidth: 2,
  },
  word: {
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  wordHorizontal: {
    marginLeft: 10,
  },
  wordVertical: {
    marginTop: 12,
  },
});
