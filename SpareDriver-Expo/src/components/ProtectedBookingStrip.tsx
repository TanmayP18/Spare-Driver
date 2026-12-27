import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { AppText as Text } from './AppText';
import { Camera, ClipboardCheck, IndianRupee, LucideIcon, MapPin, ShieldCheck, Timer } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { PLATFORM_FEE, formatCurrency } from '../utils/pricingUtils';
import { AppCard } from './AppCard';
import { GradientSurface } from './GradientSurface';

const POINTS: { key: string; icon: LucideIcon }[] = [
  { key: 'protectPointSelfie', icon: Camera },
  { key: 'protectPointMeter', icon: Timer },
  { key: 'protectPointHandover', icon: ClipboardCheck },
  { key: 'protectPointGps', icon: MapPin },
  { key: 'protectPointFare', icon: IndianRupee },
];

/** The five protections that come with every in-app booking. */
export const ProtectedBookingStrip: React.FC<{ style?: StyleProp<ViewStyle> }> = ({ style }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  return (
    <AppCard variant="featured" padding="none" style={style} testID="protected-booking-strip">
      <GradientSurface preset="emeraldTrust" style={styles.header}>
        <ShieldCheck size={20} color={colors.textOnTrust} />
        <Text style={[styles.title, { color: colors.textOnTrust }]}>{t('protectStripTitle')}</Text>
      </GradientSurface>
      <View style={styles.body}>
        {POINTS.map(({ key, icon: Icon }) => (
          <View key={key} style={styles.point}>
            <Icon size={16} color={colors.primary} />
            <Text style={[styles.text, { color: colors.textPrimary }]}>
              {t(key, { zero: formatCurrency(0), fee: formatCurrency(PLATFORM_FEE) })}
            </Text>
          </View>
        ))}
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, padding: theme.spacing.md, borderRadius: theme.radii.lg - 1 },
  body: { padding: theme.spacing.md, paddingTop: theme.spacing.xs },
  title: { ...theme.typography.label, flex: 1 },
  point: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  text: { ...theme.typography.small, flex: 1 },
});
