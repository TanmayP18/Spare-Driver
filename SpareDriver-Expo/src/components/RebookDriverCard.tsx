import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CalendarDays, Car, RotateCcw, Star } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import type { RebookOffer } from '../services/customerRetentionService';
import { theme } from '../theme';
import { getRatingLabel } from '../utils/driverReviewRatings';
import { getQuickRebookDates } from '../utils/retentionAndLoyaltyUtils';
import { formatIsoToDisplay } from '../utils/scheduleUtils';
import { AppCard } from './AppCard';
import { Avatar } from './Avatar';
import { InAppProtectionNote } from './InAppProtectionNote';
import { PrimaryButton } from './PrimaryButton';

interface RebookDriverCardProps {
  offer: RebookOffer;
  /** Called with a YYYY-MM-DD date when a quick date was tapped. */
  onRebook: (dateIso?: string) => void;
}

/** Home shortcut: book a past driver again with the saved car and pickup filled in. */
export const RebookDriverCard: React.FC<RebookDriverCardProps> = ({ offer, onRebook }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const { driver, defaultCar } = offer;
  return (
    <AppCard variant="elevated" padding="md" testID="rebook-driver-card">
      <View style={styles.row}>
        <Avatar name={driver.name} initials={driver.initials} photoUrl={driver.photoUrl} size={48} />
        <View style={styles.flex}>
          <Text style={[styles.name, { color: colors.textPrimary }]}>{driver.name}</Text>
          <View style={styles.meta}>
            <Star size={14} color={colors.starActive} fill={colors.starActive} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {`${getRatingLabel(driver, t('ratingNewLabel'))} · ${t(offer.tripsTogether === 1 ? 'rebookTripsOne' : 'rebookTrips', { count: offer.tripsTogether })}`}
            </Text>
          </View>
        </View>
      </View>
      {defaultCar ? (
        <View style={[styles.meta, styles.gap]}>
          <Car size={14} color={colors.textSecondary} />
          <Text style={[styles.metaText, { color: colors.textSecondary }]}>
            {`${defaultCar.carModel} · ${defaultCar.registrationNumber}`}
          </Text>
        </View>
      ) : null}
      <View style={styles.dates}>
        {getQuickRebookDates().map(({ key, iso }) => (
          <PrimaryButton
            key={key}
            title={t(key === 'tomorrow' ? 'rebookTomorrow' : 'rebookSaturday', {
              date: formatIsoToDisplay(iso).split(' ').slice(0, 2).join(' '),
            })}
            icon={CalendarDays}
            variant="outline"
            size="sm"
            onPress={() => onRebook(iso)}
            style={styles.dateBtn}
          />
        ))}
      </View>
      <PrimaryButton
        title={t('rebookCta')}
        icon={RotateCcw}
        onPress={() => onRebook()}
        fullWidth
        style={styles.gap}
        testID="rebook-cta"
      />
      <InAppProtectionNote compact style={styles.gap} />
    </AppCard>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  flex: { flex: 1 },
  name: { ...theme.typography.subheading },
  meta: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.xxs },
  metaText: { ...theme.typography.small, flex: 1 },
  gap: { marginTop: theme.spacing.sm },
  dates: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginTop: theme.spacing.md },
  dateBtn: { flexGrow: 1, flexBasis: 130 },
});
