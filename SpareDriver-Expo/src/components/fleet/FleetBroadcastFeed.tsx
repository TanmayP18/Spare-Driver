import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text } from '../AppText';
import { Building2, CheckCircle2, Hand } from 'lucide-react-native';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { TravelCompanyService } from '../../services/travelCompanyService';
import { theme } from '../../theme';
import { appAlert } from '../../utils/appDialog';
import { FleetBroadcast, filterBroadcastsForDriver } from '../../utils/travelCompanyUtils';
import { AppCard } from '../AppCard';
import { PrimaryButton } from '../PrimaryButton';
import { SectionHeader } from '../SectionHeader';
import { BroadcastSummary } from './BroadcastSummary';

interface FleetBroadcastFeedProps {
  driverId: string;
  isVerified: boolean;
  outstationCleared: boolean;
  avoidedCompanyIds?: ReadonlySet<string>;
}

/** Open convoy requirements this driver may answer, with one-tap interest. Hidden when empty. */
export const FleetBroadcastFeed: React.FC<FleetBroadcastFeedProps> = ({
  driverId,
  isVerified,
  outstationCleared,
  avoidedCompanyIds,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [open, setOpen] = useState<FleetBroadcast[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!isVerified) {
      setOpen([]);
      return undefined;
    }
    return TravelCompanyService.subscribeOpenFleetBroadcastsForDriver(setOpen);
  }, [isVerified]);

  const visible = useMemo(
    () => filterBroadcastsForDriver(open, { id: driverId, isVerified, outstationCleared, avoidedCompanyIds }),
    [open, driverId, isVerified, outstationCleared, avoidedCompanyIds],
  );
  if (visible.length === 0) return null;

  const toggle = async (b: FleetBroadcast, interested: boolean) => {
    if (busyId) return;
    setBusyId(b.id);
    try {
      await TravelCompanyService.expressInterestInBroadcast(b.id, driverId, interested);
    } catch {
      appAlert(t('error'), t('fbInterestFailed'), undefined, { variant: 'danger' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={styles.wrap} testID="fleet-broadcast-feed">
      <SectionHeader title={t('fbDriverTitle')} subtitle={t('fbDriverSub')} />
      {visible.map((b) => {
        const interested = b.interestedDriverIds.includes(driverId);
        return (
          <AppCard key={b.id} variant="elevated" padding="md" style={styles.card}>
            <View style={styles.companyRow}>
              <Building2 size={14} color={colors.primary} />
              <Text style={[styles.company, { color: colors.textPrimary }]}>{b.companyName}</Text>
            </View>
            <BroadcastSummary broadcast={b} />
            {interested ? (
              <View style={styles.sentRow}>
                <CheckCircle2 size={16} color={colors.success} />
                <Text style={[styles.sent, { color: colors.success }]}>{t('fbInterestSent')}</Text>
              </View>
            ) : null}
            <PrimaryButton
              title={t(interested ? 'fbWithdraw' : 'fbExpressInterest')}
              icon={interested ? undefined : Hand}
              variant={interested ? 'ghost' : 'primary'}
              size="sm"
              fullWidth
              loading={busyId === b.id}
              disabled={busyId !== null}
              onPress={() => toggle(b, !interested)}
              style={styles.btn}
            />
          </AppCard>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { marginBottom: theme.spacing.md, marginTop: theme.spacing.sm },
  card: { marginBottom: theme.spacing.sm },
  companyRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginBottom: theme.spacing.xs },
  company: { ...theme.typography.label, flexShrink: 1 },
  sentRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.sm },
  sent: { ...theme.typography.small, flexShrink: 1 },
  btn: { marginTop: theme.spacing.sm },
});
