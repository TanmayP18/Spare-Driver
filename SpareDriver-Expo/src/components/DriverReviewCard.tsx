import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { BadgeCheck, Star } from 'lucide-react-native';
import { theme } from '../theme';
import { Review } from '../types';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { getReviewerFirstName } from '../utils/driverReviewRatings';
import { SKILL_ENDORSEMENT_TAGS } from '../utils/driverSkillBadgesUtils';
import { AppCard } from './AppCard';
import { Avatar } from './Avatar';

interface StarRowProps {
  rating: number;
  size?: number;
}

export const StarRow: React.FC<StarRowProps> = ({ rating, size = 14 }) => {
  const { colors } = useAppTheme();
  const filled = Math.round(rating);
  return (
    <View style={styles.starRow}>
      {[1, 2, 3, 4, 5].map((i) => {
        const tint = i <= filled ? colors.starActive : colors.starInactive;
        return <Star key={i} size={size} color={tint} fill={i <= filled ? tint : 'transparent'} />;
      })}
    </View>
  );
};

/** One revealed customer review: first name only, date, stars, skill tags and written text. */
export const DriverReviewCard: React.FC<{ review: Review }> = ({ review }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const name = getReviewerFirstName(review.reviewerName, t('customerLabel'));
  const tags = SKILL_ENDORSEMENT_TAGS.filter((tag) => review.skillTags?.includes(tag));

  return (
    <AppCard variant="outlined" padding="md" style={styles.card}>
      <View style={styles.header}>
        <Avatar name={name} size={36} />
        <View style={styles.headerText}>
          <Text style={[styles.name, { color: colors.textPrimary }]}>{name}</Text>
          <Text style={[styles.date, theme.tabularNums, { color: colors.textSecondary }]}>
            {review.createdAt
              ? new Date(review.createdAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })
              : t('recentLabel')}
          </Text>
        </View>
        <StarRow rating={review.rating} />
      </View>
      <View style={styles.chips}>
        <View style={[styles.chip, { backgroundColor: colors.successSoft }]}>
          <BadgeCheck size={12} color={colors.successSoftText} />
          <Text style={[styles.chipText, { color: colors.successSoftText }]}>{t('verifiedTrip')}</Text>
        </View>
        {tags.map((tag) => (
          <View key={tag} style={[styles.chip, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.chipText, { color: colors.primarySoftText }]}>{t(`revSkillTag_${tag}`)}</Text>
          </View>
        ))}
      </View>
      <Text style={[styles.body, { color: review.reviewText ? colors.textPrimary : colors.textSecondary }]}>
        {review.reviewText || t('starRatingWithoutComment')}
      </Text>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: theme.spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  headerText: { flex: 1 },
  name: { ...theme.typography.subheading },
  date: { ...theme.typography.small },
  starRow: { flexDirection: 'row', gap: theme.spacing.xxs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs, marginTop: theme.spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  chipText: { ...theme.typography.micro },
  body: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },
});
