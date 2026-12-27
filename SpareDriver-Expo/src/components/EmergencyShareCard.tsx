import React, { useState } from 'react';
import { Linking, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { AppText as Text } from './AppText';
import { ChevronRight, MessageCircle, ShieldPlus } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { EmergencyContact } from '../types';
import { appAlert } from '../utils/appDialog';
import { useLiveTracking } from '../utils/liveTrackingManager';
import { buildEmergencyContactWhatsAppUrl } from '../utils/safetySuiteUtils';
import { AppCard } from './AppCard';
import { IconBadge } from './IconBadge';
import { PrimaryButton } from './PrimaryButton';

interface EmergencyShareCardProps {
  contact: EmergencyContact | null;
  bookingId: string;
  ownerUid?: string;
  customerName?: string;
  driverName: string;
  carSummary: string;
  carRegistrationNumber?: string;
  tripStartedAt: string | null;
  pickup: string;
  destination?: string;
  onAddContact: () => void;
  style?: StyleProp<ViewStyle>;
}

/** One tap on an active trip: starts (or reuses) the live GPS link and opens WhatsApp pre-filled. */
export const EmergencyShareCard: React.FC<EmergencyShareCardProps> = ({
  contact,
  bookingId,
  ownerUid,
  customerName,
  driverName,
  carSummary,
  carRegistrationNumber,
  tripStartedAt,
  pickup,
  destination,
  onAddContact,
  style,
}) => {
  const { colors } = useAppTheme();
  const { t, language } = useLanguage();
  const { startSharing } = useLiveTracking(bookingId, ownerUid);
  const [busy, setBusy] = useState(false);

  if (!contact) {
    return (
      <Pressable
        onPress={onAddContact}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.shortcut,
          { backgroundColor: colors.surfaceSunken, opacity: pressed ? 0.85 : 1 },
          style,
        ]}
        testID="emergency-contact-shortcut"
      >
        <ShieldPlus size={18} color={colors.primary} />
        <Text style={[theme.typography.label, styles.flex, { color: colors.primary }]}>{t('ecShareAddShortcut')}</Text>
        <ChevronRight size={18} color={colors.primary} />
      </Pressable>
    );
  }

  const openWhatsApp = async (liveTrackingUrl?: string) => {
    const url = buildEmergencyContactWhatsAppUrl({
      emergencyContact: contact,
      driverName,
      carSummary,
      carRegistrationNumber,
      tripStartedAt,
      liveTrackingUrl,
      language,
    });
    try {
      if (!url) throw new Error('invalid contact');
      await Linking.openURL(url);
    } catch {
      appAlert(t('error'), t('ecShareOpenFailed'), undefined, { variant: 'warning' });
    }
  };

  const handleShare = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const live = await startSharing({
        ownerRole: 'customer',
        ownerName: customerName,
        counterpartyName: driverName,
        pickupLabel: pickup,
        destinationLabel: destination,
      });
      if (live.ok) {
        await openWhatsApp(live.url);
        return;
      }
      appAlert(
        t('ecShareNoGpsTitle'),
        t('ecShareNoGpsBody'),
        [
          { text: t('cancel'), style: 'cancel' },
          { text: t('ecShareWithoutGpsBtn'), onPress: () => openWhatsApp() },
        ],
        { variant: 'warning' },
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppCard variant="tinted" padding="md" style={style} testID="emergency-share-card">
      <View style={styles.header}>
        <IconBadge icon={ShieldPlus} tone="success" size="md" />
        <View style={styles.flex}>
          <Text style={[theme.typography.subheading, { color: colors.textPrimary }]}>{t('ecShareTitle')}</Text>
          <Text style={[theme.typography.small, { color: colors.textSecondary }]}>{t('ecShareBody')}</Text>
        </View>
      </View>
      <PrimaryButton
        title={t('ecShareBtn', { name: contact.name })}
        icon={MessageCircle}
        onPress={handleShare}
        loading={busy}
        disabled={busy}
        fullWidth
        testID="emergency-share-whatsapp"
      />
    </AppCard>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  flex: { flex: 1 },
  shortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: theme.minTouch,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.md,
  },
});
