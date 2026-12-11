import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Star, MessageSquareText, BadgeCheck } from 'lucide-react-native';
import { theme } from '../../theme';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { ReviewService } from '../../services/reviewService';
import { Review } from '../../types';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const DriverReviews = ({ navigation }: any) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const fetchReviews = async () => {
    const uid = getAuth().currentUser?.uid;
    if (uid) {
      try {
        const data = await ReviewService.getDriverReviews(uid);
        setReviews(data);
      } catch (err) {
        console.warn('Error fetching driver reviews:', err);
      }
    }
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await fetchReviews();
      setLoading(false);
    };
    const unsub = navigation.addListener('focus', load);
    load();
    return unsub;
  }, [navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchReviews();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[theme.typography.bodyMd, styles.loadingText, { color: colors.textSecondary }]}>
          {t('loading')}
        </Text>
      </View>
    );
  }

  const averageRating = reviews.length > 0
    ? (reviews.reduce((acc, r) => acc + (r.rating || 5), 0) / reviews.length).toFixed(1)
    : '5.0';
  const roundedAverage = Math.round(Number(averageRating));

  const renderStars = (filled: number, size: number) => (
    <View style={styles.starsRow}>
      {[1, 2, 3, 4, 5].map(i => {
        const active = i <= filled;
        return (
          <Star
            key={i}
            size={size}
            color={active ? colors.starActive : colors.starInactive}
            fill={active ? colors.starActive : 'transparent'}
          />
        );
      })}
    </View>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + theme.spacing.xl }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      {/* RATING HERO */}
      <AppCard variant="elevated" padding="lg" style={styles.heroCard}>
        <Text style={[theme.typography.label, { color: colors.textSecondary }]}>
          {t('customerReviews')}
        </Text>
        <View style={styles.heroRow}>
          <Text style={[theme.typography.display, theme.tabularNums, { color: colors.textPrimary }]}>
            {averageRating}
          </Text>
          <Text style={[theme.typography.bodyMd, theme.tabularNums, styles.outOf, { color: colors.textSecondary }]}>
            {t('d6b_ratingOutOf')}
          </Text>
        </View>
        {renderStars(roundedAverage, 22)}
        <Text style={[theme.typography.bodyMd, theme.tabularNums, styles.heroCount, { color: colors.textSecondary }]}>
          {reviews.length} {reviews.length === 1 ? t('verifiedReviewSingular') : t('verifiedReviewPlural')}
        </Text>
      </AppCard>

      <Text style={[theme.typography.heading, styles.sectionTitle, { color: colors.textPrimary }]}>
        {t('recentFeedback')}
      </Text>

      {reviews.length === 0 ? (
        <AppCard variant="outlined" padding="lg" style={styles.emptyCard}>
          <IconBadge icon={MessageSquareText} tone="accent" size="lg" />
          <Text style={[theme.typography.heading, styles.emptyTitle, { color: colors.textPrimary }]}>
            {t('noReviewsYet')}
          </Text>
          <Text style={[theme.typography.bodyMd, styles.emptyText, { color: colors.textSecondary }]}>
            {t('noReviewsEmptyDesc')}
          </Text>
        </AppCard>
      ) : (
        reviews.map(review => {
          const stars = Math.max(1, Math.min(5, Math.round(review.rating || 5)));
          const formattedDate = review.createdAt
            ? new Date(review.createdAt).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })
            : t('recentLabel');
          const hasText = !!(review.reviewText && review.reviewText.trim());

          return (
            <AppCard key={review.id} variant="outlined" padding="md" style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <View style={[styles.avatarCircle, { backgroundColor: colors.primarySoft }]}>
                  <Text style={[theme.typography.subheading, { color: colors.primarySoftText }]}>
                    {(review.reviewerName || t('customerLabel')).substring(0, 1).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.reviewerInfo}>
                  <Text
                    style={[theme.typography.subheading, { color: colors.textPrimary }]}
                    numberOfLines={1}
                  >
                    {review.reviewerName || t('verifiedCustomerLabel')}
                  </Text>
                  <Text style={[theme.typography.small, { color: colors.textSecondary }]}>
                    {formattedDate}
                  </Text>
                </View>
                {renderStars(stars, 14)}
              </View>

              <Text
                style={[
                  theme.typography.bodyMd,
                  styles.reviewBody,
                  { color: hasText ? colors.textPrimary : colors.textSecondary },
                ]}
              >
                {hasText ? review.reviewText : t('starRatingWithoutComment')}
              </Text>

              <View style={[styles.verifiedPill, { backgroundColor: colors.successSoft }]}>
                <BadgeCheck size={14} color={colors.successSoftText} />
                <Text style={[theme.typography.micro, styles.verifiedText, { color: colors.successSoftText }]}>
                  {t('verifiedTrip')}
                </Text>
              </View>
            </AppCard>
          );
        })
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: theme.spacing.sm },
  heroCard: { alignItems: 'center', marginBottom: theme.spacing.lg },
  heroRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: theme.spacing.xs, marginBottom: theme.spacing.sm },
  outOf: { marginLeft: theme.spacing.xs, marginBottom: theme.spacing.xs },
  heroCount: { marginTop: theme.spacing.sm },
  starsRow: { flexDirection: 'row', gap: theme.spacing.xxs },
  sectionTitle: { marginBottom: theme.spacing.sm },
  reviewCard: { marginBottom: theme.spacing.sm },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.sm },
  reviewerInfo: { flex: 1, marginLeft: theme.spacing.sm, marginRight: theme.spacing.sm },
  avatarCircle: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  reviewBody: { marginBottom: theme.spacing.sm },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  verifiedText: { marginLeft: theme.spacing.xs },
  emptyCard: { alignItems: 'center', marginTop: theme.spacing.sm },
  emptyTitle: { marginTop: theme.spacing.md, marginBottom: theme.spacing.xs },
  emptyText: { textAlign: 'center' },
});
