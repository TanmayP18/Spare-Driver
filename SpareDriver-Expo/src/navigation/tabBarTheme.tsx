import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import type { BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import type { LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../context/ThemeContext';
import { AppText } from '../components/AppText';
import { makeShadow, theme } from '../theme';

const BAR_CONTENT_HEIGHT = 64;

/** Header titles are drawn natively, so the chosen font has to be passed in by name. */
const useHeaderFont = () => {
  const { fontPreset, fontFamilies } = useAppTheme();
  return fontPreset === 'modern' ? null : { fontFamily: fontFamilies.bold };
};

/**
 * Shared bottom-tab chrome: themed bar, safe-area bottom padding,
 * flat themed header. Icons render via `renderTabIcon`.
 */
export const useTabScreenOptions = (): BottomTabNavigationOptions => {
  const { colors, scaledFontSize } = useAppTheme();
  const headerFont = useHeaderFont();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'ios' ? 0 : 8);

  return {
    tabBarActiveTintColor: colors.tabActive,
    tabBarInactiveTintColor: colors.tabInactive,
    tabBarHideOnKeyboard: true,
    tabBarStyle: {
      backgroundColor: colors.tabBar,
      borderTopColor: colors.borderSubtle,
      borderTopWidth: StyleSheet.hairlineWidth,
      height: BAR_CONTENT_HEIGHT + bottomPad,
      paddingTop: 6,
      paddingBottom: bottomPad,
      borderTopLeftRadius: theme.radii.xl,
      borderTopRightRadius: theme.radii.xl,
      ...makeShadow(3, colors.shadow),
    },
    tabBarItemStyle: { paddingVertical: 2 },
    headerStyle: { backgroundColor: colors.surface },
    headerShadowVisible: false,
    headerTintColor: colors.textPrimary,
    headerTitleAlign: 'left',
    headerTitleStyle: {
      ...headerFont,
      fontSize: scaledFontSize(20),
      fontWeight: '700',
      color: colors.textPrimary,
    },
  };
};

/** Shared stack header chrome for pushed screens. */
export const useStackScreenOptions = (): NativeStackNavigationOptions => {
  const { colors, scaledFontSize } = useAppTheme();
  const headerFont = useHeaderFont();
  return {
    headerStyle: { backgroundColor: colors.surface },
    headerTintColor: colors.textPrimary,
    headerTitleStyle: { ...headerFont, fontSize: scaledFontSize(18), fontWeight: '700', color: colors.textPrimary },
    headerShadowVisible: false,
    contentStyle: { backgroundColor: colors.background },
  };
};

interface TabIconProps {
  Icon: LucideIcon;
  focused: boolean;
  color: string;
}

/** Lucide icon inside a tonal indicator pill when its tab is active. */
const TabIcon: React.FC<TabIconProps> = ({ Icon, focused, color }) => {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        styles.indicator,
        { backgroundColor: focused ? colors.tabIndicator : 'transparent' },
      ]}
    >
      <Icon size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
    </View>
  );
};

export const renderTabIcon =
  (Icon: LucideIcon) =>
  ({ focused, color }: { focused: boolean; color: string; size: number }) =>
    <TabIcon Icon={Icon} focused={focused} color={color} />;

/** Tab label that follows the chosen font and wraps to a second line instead of truncating. */
export const renderTabLabel =
  (label: string) =>
  ({ focused, color }: { focused: boolean; color: string }) =>
    (
      <AppText
        style={[styles.label, focused && styles.labelActive, { color }]}
        numberOfLines={2}
        maxFontSizeMultiplier={1.15}
      >
        {label}
      </AppText>
    );

const styles = StyleSheet.create({
  label: { ...theme.typography.micro, marginTop: 2, textAlign: 'center' },
  labelActive: { fontWeight: '800' },
  indicator: {
    width: 56,
    height: 30,
    borderRadius: theme.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
