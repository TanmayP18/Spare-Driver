import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { AlertTriangle, Star } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import {
  CustomerCautionTag,
  CustomerPositiveTag,
  CustomerReputationSummary,
} from '../types';

const POSITIVE_LABEL_KEY: Record<CustomerPositiveTag, string> = {
  paid_on_time: 'custTag_paid_on_time',
  respectful: 'custTag_respectful',
  good_car_condition: 'custTag_good_car_condition',
  clear_schedule: 'custTag_clear_schedule',
};

const CAUTION_LABEL_KEY: Record<CustomerCautionTag, string> = {
  payment_dispute: 'custTag_payment_dispute',
  rude_behavior: 'custTag_rude_behavior',
  excessive_unpaid_wait: 'custTag_excessive_unpaid_wait',
  unsafe_car: 'custTag_unsafe_car',
};

interface CustomerReputationBadgeProps {
  summary: CustomerReputationSummary;
  showTags?: boolean;
}

export const CustomerReputationBadge: React.FC<CustomerReputationBadgeProps> = ({
  summary,
  showTags = false,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const hasRating = summary.averageRating !== null && summary.ratedTripsCount > 0;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.ratingPill,
          { backgroundColor: hasRating ? colors.surfaceTinted : colors.infoSoft },
        ]}
      >
        {hasRating ? (
          <Star size={12} color={colors.warning} fill={colors.warning} />
        ) : null}
        <Text
          style={[
            styles.ratingText,
            { color: hasRating ? colors.textPrimary : colors.infoSoftText },
          ]}
        >
          {hasRating
            ? `${summary.averageRating!.toFixed(1)} · ${t('custTripsCountShort', { count: summary.completedTripsCount || summary.ratedTripsCount })}`
            : t('newCustomerLabel')}
        </Text>
      </View>

      {showTags && (summary.positiveTags.length > 0 || summary.visibleCautionTags.length > 0) && (
        <View style={styles.tagsRow}>
          {summary.positiveTags.slice(0, 3).map((item) => (
            <View
              key={`cp-${item.tag}`}
              style={[styles.tagChip, { backgroundColor: colors.successSoft }]}
            >
              <Text style={[styles.tagText, { color: colors.successSoftText }]}>
                {`${t(POSITIVE_LABEL_KEY[item.tag])} (${item.count})`}
              </Text>
            </View>
          ))}
          {summary.visibleCautionTags.map((item) => (
            <View
              key={`cc-${item.tag}`}
              style={[styles.tagChip, { backgroundColor: colors.warningSoft }]}
            >
              <AlertTriangle size={11} color={colors.warningSoftText} />
              <Text style={[styles.tagText, { color: colors.warningSoftText }]}>
                {`${t(CAUTION_LABEL_KEY[item.tag])} (${item.count})`}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 6 },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 3,
    borderRadius: theme.radii.pill,
  },
  ratingText: { ...theme.typography.micro, fontWeight: '700' },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radii.pill,
  },
  tagText: { ...theme.typography.micro, fontWeight: '600' },
});
