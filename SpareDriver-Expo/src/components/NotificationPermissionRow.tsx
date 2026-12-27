import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { BellRing } from 'lucide-react-native';
import { theme } from '../theme';
import { useLanguage } from '../context/LanguageContext';
import { useAppTheme } from '../context/ThemeContext';
import {
  NotificationPermissionState,
  ensureNotificationPermissions,
  getNotificationPermissionState,
} from '../utils/localNotificationService';

/** Preferences row showing whether trip alerts/reminders can pop up, with a one-tap enable. */
export const NotificationPermissionRow = () => {
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const [state, setState] = useState<NotificationPermissionState | null>(null);

  const refresh = useCallback(() => {
    getNotificationPermissionState().then(setState).catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
    // Re-check when the user comes back from system settings.
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const onEnable = async () => {
    const granted = await ensureNotificationPermissions();
    if (!granted) {
      Linking.openSettings().catch(() => {});
    }
    refresh();
  };

  const enabled = state === 'granted';

  return (
    <View style={styles.row}>
      <BellRing size={20} color={colors.textSecondary} strokeWidth={2} />
      <Text style={[styles.label, { color: colors.textPrimary }]}>{t('notifPerm_title')}</Text>
      {enabled ? (
        <View style={[styles.pill, { backgroundColor: colors.successSoft }]}>
          <Text style={[styles.pillText, { color: colors.successSoftText }]}>{t('notifPerm_enabled')}</Text>
        </View>
      ) : (
        <Pressable
          onPress={onEnable}
          hitSlop={theme.hitSlop}
          accessibilityRole="button"
          accessibilityLabel={t('notifPerm_enable')}
          style={({ pressed }) => [
            styles.pill,
            styles.enableBtn,
            { backgroundColor: colors.primarySoft, opacity: pressed ? 0.75 : 1 },
          ]}
        >
          <Text style={[styles.pillText, { color: colors.primarySoftText }]}>{t('notifPerm_enable')}</Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  label: { ...theme.typography.label, flex: 1 },
  pill: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  enableBtn: { paddingVertical: theme.spacing.xs },
  pillText: { ...theme.typography.micro },
});
