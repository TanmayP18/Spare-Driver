import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text } from '../AppText';
import { CalendarDays, Car, MapPin } from 'lucide-react-native';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { theme } from '../../theme';
import { formatIsoToDisplay } from '../../utils/scheduleUtils';
import { FleetBroadcast } from '../../utils/travelCompanyUtils';

/** Dates, route, trip type, car and driver counts of a convoy requirement. */
export const BroadcastSummary: React.FC<{ broadcast: FleetBroadcast }> = ({ broadcast: b }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const dates =
    b.endDate > b.startDate
      ? `${formatIsoToDisplay(b.startDate)} – ${formatIsoToDisplay(b.endDate)}`
      : formatIsoToDisplay(b.startDate);
  const rows = [
    { key: 'dates', Icon: CalendarDays, text: dates },
    { key: 'route', Icon: MapPin, text: `${b.pickupArea} – ${b.dropArea}` },
    {
      key: 'counts',
      Icon: Car,
      text: [
        t(b.tripType === 'outstation' ? 'outstation' : 'localWithinCity'),
        t('fbCounts', { cars: b.carCount, drivers: b.driversNeeded }),
      ].join(' · '),
    },
  ];
  return (
    <View style={styles.box}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{b.title}</Text>
      {rows.map(({ key, Icon, text }) => (
        <View key={key} style={styles.row}>
          <Icon size={14} color={colors.textSecondary} />
          <Text style={[styles.text, theme.tabularNums, { color: colors.textSecondary }]}>{text}</Text>
        </View>
      ))}
      {b.notes ? <Text style={[styles.text, { color: colors.textPrimary }]}>{b.notes}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { gap: theme.spacing.xs },
  title: { ...theme.typography.subheading },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  text: { ...theme.typography.small, flexShrink: 1 },
});
