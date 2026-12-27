import React from 'react';
import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';
import { makeShadow, theme } from '../theme';
import { AppText as Text } from './AppText';

const LOGO = require('../../assets/icon.png');

interface LogoProps {
  size?: 'medium' | 'large';
  vertical?: boolean;
  style?: StyleProp<ViewStyle>;
}

const SIZES = {
  medium: { mark: 52, text: 22 },
  large: { mark: 88, text: 28 },
} as const;

/** The Spare Driver emblem and wordmark, for use on a hero gradient. */
export const Logo: React.FC<LogoProps> = ({ size = 'medium', vertical = false, style }) => {
  const { colors } = useAppTheme();
  const { mark, text } = SIZES[size];
  const radius = Math.round(mark * 0.26);
  return (
    <View
      style={[styles.container, vertical && styles.vertical, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Spare Driver"
    >
      <View
        style={[
          styles.ring,
          { borderRadius: radius + 4, borderColor: colors.gradientChipBorder, backgroundColor: colors.gradients.hero[0] },
          makeShadow(3, colors.shadow),
        ]}
      >
        <Image source={LOGO} style={{ width: mark, height: mark, borderRadius: radius }} />
      </View>
      <Text style={[styles.word, { fontSize: text, color: colors.textOnHero }]}>
        Spare<Text style={{ color: colors.gradients.goldPartner[0] }}> Driver</Text>
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm + 4 },
  vertical: { flexDirection: 'column' },
  ring: { borderWidth: 2, padding: 2 },
  word: { fontWeight: '800', letterSpacing: -0.3, flexShrink: 1 },
});
