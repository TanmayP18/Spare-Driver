import React, { useEffect, useState } from 'react';
import { Linking, Share, StyleSheet, View } from 'react-native';
import { AppText as Text } from '../AppText';
import { CalendarDays, Car, ChevronRight, LucideIcon, Navigation, Share2, User, Users } from 'lucide-react-native';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { TravelCompanyService } from '../../services/travelCompanyService';
import { theme } from '../../theme';
import type { Booking } from '../../types';
import { appAlert } from '../../utils/appDialog';
import { buildLiveTrackingUrl } from '../../utils/liveTrackingUtils';
import { formatFleetCar } from '../../utils/travelCompanyUtils';
import { AppCard } from '../AppCard';
import { PrimaryButton } from '../PrimaryButton';
import { StatusBadge } from '../StatusBadge';
import { formatIsoToDisplay } from '../../utils/scheduleUtils';

interface FleetCarCardProps {
  booking: Booking;
  driverName?: string;
  onPress: () => void;
}

/** One dispatched car on the live board: car, driver, end client, dates, status and live GPS. */
export const FleetCarCard: React.FC<FleetCarCardProps> = ({ booking, driverName, onPress }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [liveToken, setLiveToken] = useState<string | null>(null);
  const isLive = booking.status === 'accepted' || booking.status === 'in_progress';

  useEffect(() => {
    setLiveToken(null);
    return isLive ? TravelCompanyService.subscribeDriverLiveShare(booking.id, setLiveToken) : undefined;
  }, [booking.id, isLive]);

  const car = formatFleetCar({ carModel: booking.carModel, registrationNumber: booking.carRegistrationNumber });
  const start = formatIsoToDisplay(booking.startDate || booking.date);
  const end = booking.endDate ? formatIsoToDisplay(booking.endDate) : start;
  const dates = end !== start ? `${start} – ${end}` : start;
  const rows: { key: string; Icon: LucideIcon; label: string; value: string }[] = [
    { key: 'driver', Icon: User, label: t('fdDriver'), value: driverName || '-' },
    { key: 'client', Icon: Users, label: t('fdEndClient'), value: booking.guardianDetails?.passengerName || '-' },
    { key: 'dates', Icon: CalendarDays, label: t('fdDates'), value: `${dates}, ${booking.startTime}` },
  ];

  const explainNotSharing = () => appAlert(t('fdGpsOffTitle'), t('fdGpsOffBody'), undefined, { variant: 'info' });
  const openMap = () => {
    if (!liveToken) return explainNotSharing();
    Linking.openURL(buildLiveTrackingUrl(liveToken)).catch(() =>
      appAlert(t('error'), t('fdGpsOpenFailed'), undefined, { variant: 'danger' }),
    );
  };
  const shareMap = () => {
    if (!liveToken) return explainNotSharing();
    Share.share({ message: t('fdGpsShareMsg', { car, url: buildLiveTrackingUrl(liveToken) }) }).catch(() => {});
  };

  return (
    <AppCard variant="elevated" padding="md" style={styles.card} onPress={onPress} accessibilityLabel={car}>
      <View style={styles.top}>
        <Car size={18} color={colors.primary} />
        <Text style={[styles.car, { color: colors.textPrimary }]}>{car}</Text>
        <StatusBadge status={booking.status} booking={booking} size="sm" />
      </View>
      {rows.map(({ key, Icon, label, value }) => (
        <View key={key} style={styles.row}>
          <Icon size={14} color={colors.textSecondary} />
          <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
          <Text style={[styles.value, theme.tabularNums, { color: colors.textPrimary }]}>{value}</Text>
        </View>
      ))}
      <View style={styles.actions}>
        {isLive ? (
          <PrimaryButton
            title={t(liveToken ? 'fdLiveGps' : 'fdGpsWaiting')}
            icon={Navigation}
            size="sm"
            variant={liveToken ? 'primary' : 'outline'}
            onPress={openMap}
            style={styles.action}
            testID={`fleet-gps-${booking.id}`}
          />
        ) : null}
        <PrimaryButton
          title={t('fdOpenTrip')}
          icon={ChevronRight}
          size="sm"
          variant="outline"
          onPress={onPress}
          style={styles.action}
          testID={`fleet-open-${booking.id}`}
        />
        {liveToken ? (
          <PrimaryButton title={t('fdGpsShare')} icon={Share2} size="sm" variant="ghost" onPress={shareMap} style={styles.action} />
        ) : null}
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: theme.spacing.sm },
  top: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.xs },
  car: { ...theme.typography.subheading, flex: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm, marginTop: theme.spacing.xs },
  label: { ...theme.typography.small },
  value: { ...theme.typography.small, flex: 1, textAlign: 'right' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginTop: theme.spacing.md },
  action: { flexGrow: 1 },
});
