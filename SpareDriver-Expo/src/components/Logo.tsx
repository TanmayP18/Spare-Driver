import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Car } from 'lucide-react-native';
import { theme } from '../theme';
import { useAppTheme } from '../context/ThemeContext';

interface LogoProps {
  size?: 'small' | 'medium' | 'large';
  color?: string;
  vertical?: boolean;
  style?: ViewStyle;
}

export const Logo = ({ size = 'medium', color, vertical = false, style }: LogoProps) => {
  const { isDark, colors } = useAppTheme();

  const getIconSize = () => {
    switch (size) {
      case 'small': return 24;
      case 'large': return 64;
      case 'medium':
      default: return 40;
    }
  };

  const getTextSize = () => {
    switch (size) {
      case 'small': return 16;
      case 'large': return 28;
      case 'medium':
      default: return 22;
    }
  };

  const iconPadding = size === 'large' ? 12 : size === 'small' ? 6 : 8;
  const iconRadius = size === 'large' ? 14 : size === 'small' ? 8 : 10;
  const iconMargin = size === 'large' ? 12 : 8;

  const brandIconBg = color || colors.primary;
  const brandTextColor = color || (isDark ? '#F8FAFC' : colors.primary);

  return (
    <View style={[styles.container, vertical && { flexDirection: 'column' }, style]}>
      <View
        style={[
          styles.iconWrapper,
          {
            backgroundColor: brandIconBg,
            padding: iconPadding,
            borderRadius: iconRadius,
            marginRight: vertical ? 0 : iconMargin,
            marginBottom: vertical ? 8 : 0,
          },
        ]}
      >
        <Car size={getIconSize() * 0.6} color="#FFFFFF" strokeWidth={2.5} />
      </View>
      <Text style={[styles.text, { fontSize: getTextSize(), color: brandTextColor }]}>
        Spare Driver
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
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '900',
    letterSpacing: -0.5,
  },
});
