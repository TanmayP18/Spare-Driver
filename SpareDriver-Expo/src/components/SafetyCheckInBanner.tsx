import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { CheckCircle2, Clock, Moon, ShieldAlert } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { AppCard } from './AppCard';
import { PrimaryButton } from './PrimaryButton';
import {
  evaluateSafetyCheckIn,
  loadLastCheckInTimestamp,
  saveLastCheckInTimestamp,
} from '../utils/handoverSafetyUtils';

interface SafetyCheckInBannerProps {
  bookingId: string;
  status?: string;
  /** Epoch ms when the trip is expected to end, or null if unknown. */
  expectedEndTime: number | null;
  onOpenSos: () => void;
}

const RE_EVALUATE_MS = 60 * 1000;

const formatClock = (ts: number) => {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

/**
 * Shown during an in-progress trip late at night or once it overruns its
 * expected end. "I'm safe" snoozes it for an hour; "Need help" opens SOS.
 */
export const SafetyCheckInBanner: React.FC<SafetyCheckInBannerProps> = ({
  bookingId,
  status,
  expectedEndTime,
  onOpenSos,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [now, setNow] = useState(() => Date.now());
  const [lastCheckInAt, setLastCheckInAt] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadLastCheckInTimestamp(bookingId).then(ts => {
      if (!cancelled) {
        setLastCheckInAt(ts);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [bookingId]);

  useEffect(() => {
    if (status !== 'in_progress') {
      return undefined;
    }
    const id = setInterval(() => setNow(Date.now()), RE_EVALUATE_MS);
    return () => clearInterval(id);
  }, [status]);

  const handleSafe = useCallback(() => {
    const ts = Date.now();
    setLastCheckInAt(ts);
    setNow(ts);
    saveLastCheckInTimestamp(bookingId, ts);
  }, [bookingId]);

  const { shouldPrompt, reason, recentlyCheckedIn } = evaluateSafetyCheckIn({
    status,
    now,
    expectedEndTime,
    lastCheckInAt,
  });

  if (status !== 'in_progress') {
    return null;
  }

  if (recentlyCheckedIn && lastCheckInAt) {
    return (
      <View
        style={[styles.pill, { backgroundColor: colors.successSoft }]}
        accessibilityRole="text"
      >
        <CheckCircle2 size={16} color={colors.successSoftText} />
        <Text
          style={[
            theme.typography.label,
            theme.tabularNums,
            { color: colors.successSoftText },
          ]}
        >
          {t('checkIn_checkedInAt', { time: formatClock(lastCheckInAt) })}
        </Text>
      </View>
    );
  }

  if (!shouldPrompt || !reason) {
    return null;
  }

  const isOvertime = reason === 'overtime';
  const Icon = isOvertime ? Clock : Moon;

  return (
    <AppCard variant="elevated" padding="none" testID="safety-checkin-banner">
      <View style={[styles.inner, { backgroundColor: colors.warningSoft }]}>
        <View style={styles.headerRow}>
          <Icon size={22} color={colors.warningSoftText} />
          <View style={styles.flex1}>
            <Text
              style={[theme.typography.subheading, { color: colors.warningSoftText }]}
              accessibilityRole="header"
            >
              {t(isOvertime ? 'checkIn_overtimeTitle' : 'checkIn_lateNightTitle')}
            </Text>
            <Text style={[theme.typography.bodyMd, { color: colors.warningSoftText }]}>
              {t(isOvertime ? 'checkIn_overtimeBody' : 'checkIn_lateNightBody')}
            </Text>
          </View>
        </View>
        <View style={styles.actions}>
          <Pressable
            onPress={handleSafe}
            accessibilityRole="button"
            accessibilityLabel={t('checkIn_imSafe')}
            testID="safety-checkin-safe"
            style={({ pressed }) => [
              styles.flex1,
              styles.safeBtn,
              { backgroundColor: colors.successSoft, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <CheckCircle2 size={18} color={colors.successSoftText} />
            <Text
              style={[theme.typography.label, { color: colors.successSoftText }]}
            >
              {t('checkIn_imSafe')}
            </Text>
          </Pressable>
          <View style={styles.flex1}>
            <PrimaryButton
              title={t('checkIn_needHelp')}
              onPress={onOpenSos}
              icon={ShieldAlert}
              variant="danger"
              fullWidth
              testID="safety-checkin-help"
            />
          </View>
        </View>
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
  },
  inner: {
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    gap: theme.spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
  },
  flex1: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  safeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    minHeight: 48,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.md,
  },
});
