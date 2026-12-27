import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text } from '../AppText';
import { Info } from 'lucide-react-native';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { TravelCompanyService } from '../../services/travelCompanyService';
import { theme } from '../../theme';
import type { Booking } from '../../types';
import { useLiveTracking } from '../../utils/liveTrackingManager';

interface FleetLiveShareSyncProps {
  booking: Pick<Booking, 'id' | 'status' | 'companyName'>;
  driverUid: string;
}

/**
 * Driver side of the per-car GPS button. While the driver shares this trip's live location, its
 * link is also given to the travel company, and the driver is told so. It is withdrawn when
 * sharing stops.
 */
export const FleetLiveShareSync: React.FC<FleetLiveShareSyncProps> = ({ booking, driverUid }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const { isSharingThisBooking, session } = useLiveTracking(booking.id, driverUid);
  const isLive = booking.status === 'accepted' || booking.status === 'in_progress';
  const token = isLive && isSharingThisBooking ? session.token : null;

  useEffect(() => {
    TravelCompanyService.setDriverLiveShare(booking.id, driverUid, token).catch((e) =>
      console.warn('Fleet live link not updated:', e),
    );
  }, [booking.id, driverUid, token]);

  if (!isLive) return null;
  return (
    <View style={[styles.note, { backgroundColor: colors.infoSoft }]}>
      <Info size={16} color={colors.infoSoftText} />
      <Text style={[styles.text, { color: colors.infoSoftText }]}>
        {t('fpGpsDisclosure', { company: booking.companyName || t('travelCompanyLabel') })}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  note: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    marginBottom: theme.spacing.md,
  },
  text: { ...theme.typography.small, flex: 1 },
});
