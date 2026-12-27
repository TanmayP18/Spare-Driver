import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { AppText as Text } from '../AppText';
import { Building2 } from 'lucide-react-native';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { theme } from '../../theme';
import type { Booking } from '../../types';

interface FleetPartnerBadgeProps {
  booking: Pick<Booking, 'isTravelCompanyBooking' | 'companyName'>;
  style?: StyleProp<ViewStyle>;
}

/** Shown to drivers. firestore.rules lets only Admin-verified companies set the booking flag. */
export const FleetPartnerBadge: React.FC<FleetPartnerBadgeProps> = ({ booking, style }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  if (booking.isTravelCompanyBooking !== true) return null;
  return (
    <View style={[styles.pill, { backgroundColor: colors.primarySoft }, style]} testID="fleet-partner-badge">
      <Building2 size={13} color={colors.primarySoftText} />
      <Text style={[styles.text, { color: colors.primarySoftText }]}>
        {[t('fpBadge'), booking.companyName].filter(Boolean).join(' · ')}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 3,
    borderRadius: theme.radii.pill,
  },
  text: { ...theme.typography.micro, flexShrink: 1 },
});
