import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Car } from 'lucide-react-native';
import { theme } from '../theme';
import { useAppTheme } from '../context/ThemeContext';

interface LogoProps {
  size?: 'small' | 'medium' | 'large';
  color?: string;
  style?: ViewStyle;
}

export const Logo = ({ size = 'medium', color, style }: LogoProps) => {
  const { isDark } = useAppTheme();

  const getIconSize = () => {
    switch(size) {
      case 'small': return 24;
      case 'large': return 64;
      case 'medium':
      default: return 40;
    }
  };

  const getTextSize = () => {
    switch(size) {
      case 'small': return 16;
      case 'large': return 32;
      case 'medium':
      default: return 24;
    }
  };

  const brandIconBg = color || (isDark ? '#3B82F6' : theme.colors.primary);
  const brandTextColor = color || (isDark ? '#F8FAFC' : theme.colors.primary);

  return (
    <View style={[styles.container, style]}>
      <View style={[styles.iconWrapper, { backgroundColor: brandIconBg }]}>
        <Car size={getIconSize() * 0.6} color="#FFFFFF" strokeWidth={2.5} />
      </View>
      <Text style={[styles.text, { fontSize: getTextSize(), color: brandTextColor }]}>Spare Driver</Text>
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
    padding: 8,
    borderRadius: 8,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '900',
    letterSpacing: -0.5,
  }
});
