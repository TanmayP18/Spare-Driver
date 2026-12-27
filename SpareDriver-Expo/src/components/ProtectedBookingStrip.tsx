import React, { useState } from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { AppText as Text } from './AppText';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  IndianRupee,
  LucideIcon,
  MapPin,
  ShieldCheck,
  Timer,
} from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { PLATFORM_FEE, formatCurrency } from '../utils/pricingUtils';

const POINTS: { key: string; icon: LucideIcon }[] = [
  { key: 'protectPointSelfie', icon: Camera },
  { key: 'protectPointMeter', icon: Timer },
  { key: 'protectPointHandover', icon: ClipboardCheck },
  { key: 'protectPointGps', icon: MapPin },
  { key: 'protectPointFare', icon: IndianRupee },
];

interface ProtectedBookingStripProps {
  style?: StyleProp<ViewStyle>;
  /** Extra assurance shown under the five points. */
  children?: React.ReactNode;
}

/** The protections that come with every in-app booking. One line until tapped. */
export const ProtectedBookingStrip: React.FC<ProtectedBookingStripProps> = ({ style, children }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <View style={[styles.card, { backgroundColor: colors.successSoft }, style]} testID="protected-booking-strip">
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={t('protectStripTitle')}
        testID="protected-booking-toggle"
        style={styles.header}
      >
        <ShieldCheck size={20} color={colors.successSoftText} />
        <Text style={[styles.title, { color: colors.successSoftText }]}>{t('protectStripTitle')}</Text>
        <Chevron size={18} color={colors.successSoftText} />
      </Pressable>
      {open ? (
        <View style={styles.body}>
          {POINTS.map(({ key, icon: Icon }) => (
            <View key={key} style={styles.point}>
              <Icon size={16} color={colors.successSoftText} />
              <Text style={[styles.text, { color: colors.successSoftText }]}>
                {t(key, { zero: formatCurrency(0), fee: formatCurrency(PLATFORM_FEE) })}
              </Text>
            </View>
          ))}
          {children}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: theme.radii.lg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: theme.minTouch,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  body: { paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.md, gap: theme.spacing.sm },
  title: { ...theme.typography.label, flex: 1 },
  point: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  text: { ...theme.typography.small, flex: 1 },
});
