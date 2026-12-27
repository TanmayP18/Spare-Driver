import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { Award, BadgeCheck, Crown, LucideIcon, Smartphone } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { CustomerReputationSummary } from '../types';
import { CustomerTrustBadge, evaluateCustomerTrustTiers } from '../utils/customerTrustUtils';
import { evaluateCustomerLoyalty } from '../utils/retentionAndLoyaltyUtils';
import { IconBadgeTone, resolveTone } from './IconBadge';

export const TRUST_BADGE_META: Record<CustomerTrustBadge, { labelKey: string; icon: LucideIcon; tone: IconBadgeTone }> = {
  phone_verified: { labelKey: 'ctPhone', icon: Smartphone, tone: 'info' },
  verified_owner: { labelKey: 'ctOwner', icon: BadgeCheck, tone: 'success' },
  trusted_regular: { labelKey: 'ctRegular', icon: Award, tone: 'warning' },
};

const LOYAL_RIDER_META = { labelKey: 'ctLoyalRider', icon: Crown, tone: 'success' as IconBadgeTone };

interface CustomerTrustBadgesProps {
  customer?: { phoneVerified?: boolean; customerOwnerVerified?: boolean } | null;
  reputation?: CustomerReputationSummary | null;
}

/** The customer's earned trust pills. Wraps instead of truncating. */
export const CustomerTrustBadges: React.FC<CustomerTrustBadgesProps> = ({ customer, reputation }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const { earnedBadges } = evaluateCustomerTrustTiers({
    phoneVerified: customer?.phoneVerified,
    customerOwnerVerified: customer?.customerOwnerVerified,
    completedTripsCount: reputation?.provenTripsCount,
    averageRating: reputation?.averageRating,
  });
  const badges = [
    ...earnedBadges.map((badge) => TRUST_BADGE_META[badge]),
    ...(evaluateCustomerLoyalty(reputation?.provenTripsCount).isLoyalRider ? [LOYAL_RIDER_META] : []),
  ];
  if (badges.length === 0) return null;
  return (
    <View style={styles.row} testID="customer-trust-badges">
      {badges.map(({ labelKey, icon: Icon, tone }) => {
        const { bg, fg } = resolveTone(colors, tone, false);
        return (
          <View key={labelKey} style={[styles.pill, { backgroundColor: bg }]}>
            <Icon size={12} color={fg} />
            <Text style={[styles.text, { color: fg }]}>{t(labelKey)}</Text>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 3,
  },
  text: { ...theme.typography.micro, flexShrink: 1 },
});
