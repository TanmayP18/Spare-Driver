import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { AppText as Text } from './AppText';
import { BadgeCheck, ChevronRight, Compass, Fingerprint, IndianRupee, LucideIcon, Route } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { TrustPassport, getTrustPassport } from '../services/trustPassportService';
import { theme } from '../theme';
import { BottomSheetModal } from './BottomSheetModal';
import { DriverSkillBadgesRow } from './DriverSkillBadgesRow';
import { GradientSurface } from './GradientSurface';
import { IconBadge, IconBadgeTone } from './IconBadge';
import { SheetScrollView } from './KeyboardAwareScrollView';

interface DriverTrustPassportModalProps {
  visible: boolean;
  onClose: () => void;
  driverId: string;
  driverName: string;
}

const PassportRow = ({ icon, tone, label, value }: { icon: LucideIcon; tone: IconBadgeTone; label: string; value: string }) => {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.row, { borderBottomColor: colors.borderSubtle }]}>
      <IconBadge icon={icon} tone={tone} size="sm" />
      <View style={styles.flex}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
        <Text style={[styles.value, { color: colors.textPrimary }]}>{value}</Text>
      </View>
    </View>
  );
};

/** Live trust data for one driver, loaded each time the sheet opens. */
export const DriverTrustPassportModal: React.FC<DriverTrustPassportModalProps> = ({
  visible,
  onClose,
  driverId,
  driverName,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [passport, setPassport] = useState<TrustPassport | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    setPassport(null);
    setFailed(false);
    getTrustPassport(driverId)
      .then((data) => active && setPassport(data))
      .catch((e) => {
        console.warn('Trust passport not loaded:', e);
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [visible, driverId]);

  const verified = passport?.driver.verificationStatus === 'verified';
  const cleared = passport?.driver.outstationCleared === true;

  return (
    <BottomSheetModal visible={visible} onClose={onClose} title={t('passportTitle')} testID="trust-passport-modal">
      {passport ? (
        <SheetScrollView>
          <GradientSurface preset={verified ? 'emeraldTrust' : 'hero'} style={styles.banner}>
            <Fingerprint size={28} color={colors.textOnTrust} />
            <View style={styles.flex}>
              <Text style={[styles.bannerName, { color: colors.textOnTrust }]}>{driverName}</Text>
              <Text style={[styles.label, { color: colors.textOnTrust }]}>
                {t(verified ? 'verified' : 'passportPending')}
              </Text>
            </View>
          </GradientSurface>
          <PassportRow
            icon={BadgeCheck}
            tone={verified ? 'success' : 'warning'}
            label={t('passportDl')}
            value={t(verified ? 'verified' : 'passportPending')}
          />
          <PassportRow
            icon={Route}
            tone="primary"
            label={t('passportTrips')}
            value={`${passport.completedTrips}${passport.completedTripsIsMinimum ? '+' : ''}`}
          />
          <PassportRow
            icon={Compass}
            tone={cleared ? 'success' : 'neutral'}
            label={t('passportOutstation')}
            value={t(cleared ? 'ogClearedBadge' : 'passportLocal')}
          />
          <PassportRow icon={IndianRupee} tone="success" label={t('passportDirectPay')} value={t('passportDirectPayBody')} />
          <Text style={[styles.label, styles.skillsLabel, { color: colors.textSecondary }]}>{t('passportSkills')}</Text>
          <DriverSkillBadgesRow
            skillProfile={passport.driver.skillProfile}
            endorsedBadges={passport.driver.endorsedBadges}
            nonSmokerSuspended={passport.nonSmokerSuspended}
            maxVisible={8}
          />
          <Text style={[styles.note, { color: colors.textSecondary }]}>{t('passportSkillsNote')}</Text>
        </SheetScrollView>
      ) : failed ? (
        <Text style={[styles.value, styles.state, { color: colors.textSecondary }]}>{t('passportLoadFailed')}</Text>
      ) : (
        <ActivityIndicator color={colors.primary} style={styles.state} />
      )}
    </BottomSheetModal>
  );
};

/** Chip that opens the Trust Passport. */
export const TrustPassportChip: React.FC<{ driverId: string; driverName: string; style?: StyleProp<ViewStyle> }> = ({
  driverId,
  driverName,
  style,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={theme.hitSlop}
        accessibilityRole="button"
        accessibilityLabel={t('passportTitle')}
        testID="trust-passport-chip"
        style={({ pressed }) => [styles.chip, { backgroundColor: colors.primarySoft, opacity: pressed ? 0.75 : 1 }, style]}
      >
        <Fingerprint size={14} color={colors.primarySoftText} />
        <Text style={[styles.chipText, { color: colors.primarySoftText }]}>{t('passportChip')}</Text>
        <ChevronRight size={14} color={colors.primarySoftText} />
      </Pressable>
      <DriverTrustPassportModal visible={open} onClose={() => setOpen(false)} driverId={driverId} driverName={driverName} />
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  flex: { flex: 1 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderRadius: theme.radii.lg,
  },
  bannerName: { ...theme.typography.heading },
  label: { ...theme.typography.small },
  value: { ...theme.typography.label, ...theme.tabularNums },
  skillsLabel: { marginTop: theme.spacing.md, marginBottom: theme.spacing.xs },
  note: { ...theme.typography.micro, marginTop: theme.spacing.sm },
  state: { textAlign: 'center', paddingVertical: theme.spacing.xl },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 5,
  },
  chipText: { ...theme.typography.micro, flexShrink: 1 },
});
