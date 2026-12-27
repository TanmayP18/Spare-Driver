import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { AppText as Text } from './AppText';
import { Compass } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { DriverService } from '../services/driverService';
import { OutstationGateService } from '../services/outstationGateService';
import { theme } from '../theme';
import { appAlert } from '../utils/appDialog';
import { OutstationEligibility } from '../utils/outstationGateUtils';
import { AppCard } from './AppCard';
import { IconBadge } from './IconBadge';
import { OutstationClearedBadge } from './OutstationClearedBadge';
import { outstationProgressText } from '../utils/outstationProgressText';
import { createSubmitLock } from '../utils/submitGuard';
import { PrimaryButton } from './PrimaryButton';

/** Admin card: a driver's Outstation progress and the veteran override switch. */
export const OutstationFastTrackCard: React.FC<{ driverId: string }> = ({ driverId }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [approved, setApproved] = useState(false);
  const [eligibility, setEligibility] = useState<OutstationEligibility | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const saveLock = useRef(createSubmitLock()).current;

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const driver = await DriverService.getDriverById(driverId);
      if (!driver) throw new Error('driver not readable');
      setName(driver.name);
      setApproved(driver.outstationFastTrackApproved === true);
      setEligibility(await OutstationGateService.getFromBookings(driver));
    } catch (e) {
      console.warn('Outstation status not loaded:', e);
      setFailed(true);
    }
  }, [driverId]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (next: boolean) => {
    if (!saveLock.acquire()) return;
    setSaving(true);
    try {
      await OutstationGateService.setFastTrack(driverId, next);
      setApproved(next);
      await load();
    } catch {
      appAlert(t('error'), t('ogAdminSaveFailed'), undefined, { variant: 'danger' });
    } finally {
      saveLock.release();
      setSaving(false);
    }
  };

  const confirmToggle = (next: boolean) =>
    appAlert(
      t(next ? 'ogAdminOnTitle' : 'ogAdminOffTitle'),
      t(next ? 'ogAdminOnBody' : 'ogAdminOffBody', { name }),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('confirm'), style: next ? 'default' : 'destructive', onPress: () => save(next) },
      ],
      { variant: next ? 'confirm' : 'danger' },
    );

  return (
    <AppCard variant="outlined" padding="md" style={styles.card} testID="outstation-fast-track-card">
      <View style={styles.row}>
        <IconBadge icon={Compass} tone="primary" size="sm" shape="rounded" />
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('ogAdminTitle')}</Text>
        <Switch
          value={approved}
          onValueChange={confirmToggle}
          disabled={saving || !eligibility}
          trackColor={{ false: colors.borderStrong, true: colors.success }}
          thumbColor={colors.textOnHero}
          accessibilityLabel={t('ogAdminTitle')}
          testID="outstation-fast-track-switch"
        />
      </View>
      <Text style={[styles.body, { color: colors.textSecondary }]}>{t('ogAdminBody')}</Text>
      {failed ? (
        <View style={styles.status}>
          <Text style={[styles.progress, { color: colors.warningSoftText }]}>{t('s2FastTrackFailed')}</Text>
          <PrimaryButton title={t('uxRetry')} variant="outline" size="sm" onPress={load} testID="outstation-fast-track-retry" />
        </View>
      ) : null}
      {eligibility ? (
        <View style={styles.status}>
          {eligibility.unlocked ? (
            <OutstationClearedBadge />
          ) : (
            <Text style={[styles.locked, { color: colors.warningSoftText, backgroundColor: colors.warningSoft }]}>
              {t('ogAdminLocked')}
            </Text>
          )}
          <Text style={[styles.progress, { color: colors.textPrimary }]}>
            {outstationProgressText(eligibility, t)}
          </Text>
        </View>
      ) : null}
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  title: { ...theme.typography.subheading, flex: 1 },
  body: { ...theme.typography.small, marginTop: theme.spacing.sm },
  status: { gap: theme.spacing.xs, marginTop: theme.spacing.sm },
  locked: {
    ...theme.typography.micro,
    alignSelf: 'flex-start',
    borderRadius: theme.radii.pill,
    overflow: 'hidden',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
  },
  progress: { ...theme.typography.small, fontVariant: ['tabular-nums'] },
});
