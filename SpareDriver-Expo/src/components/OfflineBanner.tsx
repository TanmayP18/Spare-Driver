import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WifiOff } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme, makeShadow } from '../theme';
import { useNetworkStatus } from '../hooks/useNetworkStatus';

/**
 * Global "no internet" strip pinned just below the status bar. Renders nothing
 * while online, so it never shifts layout or adds clutter in the normal case.
 */
export const OfflineBanner: React.FC = () => {
  const { isOffline, isChecking, checkNow } = useNetworkStatus();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  if (!isOffline) {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.container,
        { paddingTop: insets.top + 6, backgroundColor: colors.warningSoft, borderColor: colors.borderSubtle },
        makeShadow(2, colors.shadow),
      ]}
      testID="offline-banner"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <View style={styles.row}>
        <WifiOff size={20} strokeWidth={2} color={colors.warningSoftText} style={styles.fixed} />
        <Text style={[theme.typography.small, styles.message, { color: colors.warningSoftText }]}>
          {t('offlineBanner_message')}
        </Text>
        <Pressable
          onPress={() => {
            checkNow();
          }}
          disabled={isChecking}
          accessibilityRole="button"
          accessibilityLabel={t('retry')}
          accessibilityState={{ disabled: isChecking, busy: isChecking }}
          hitSlop={theme.hitSlop}
          testID="offline-banner-retry"
          style={({ pressed }) => [
            styles.retry,
            {
              borderColor: colors.warningSoftText,
              transform: [{ scale: pressed ? theme.motion.pressScale : 1 }],
            },
          ]}
        >
          {isChecking ? (
            <ActivityIndicator size="small" color={colors.warningSoftText} />
          ) : (
            <Text style={[theme.typography.label, { color: colors.warningSoftText }]}>
              {t('retry')}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    paddingBottom: 6,
    paddingHorizontal: theme.spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  fixed: { flexShrink: 0 },
  message: { flex: 1, minWidth: 0 },
  retry: {
    flexShrink: 0,
    minWidth: 72,
    minHeight: 32,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default OfflineBanner;
