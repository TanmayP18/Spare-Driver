import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MessageSquareText } from 'lucide-react-native';
import { theme } from '../../theme';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { DriverReviewCard, StarRow } from '../../components/DriverReviewCard';
import { getRatingLabel, resolveDriverRating } from '../../utils/driverReviewRatings';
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

  // Same one-vote-per-customer average that customers see on the public profile.
  const summary = resolveDriverRating({ recordCount: reviews.length, revealedReviews: reviews });
  const rating = { avgRating: summary.averageRating, reviewCount: summary.uniqueReviewCount };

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
            {getRatingLabel(rating, t('ratingNewLabel'))}
          </Text>
          {rating.reviewCount > 0 ? (
            <Text style={[theme.typography.bodyMd, theme.tabularNums, styles.outOf, { color: colors.textSecondary }]}>
              {t('d6b_ratingOutOf')}
            </Text>
          ) : null}
        </View>
        <StarRow rating={rating.avgRating} size={22} />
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
        reviews.map((review) => <DriverReviewCard key={review.id} review={review} />)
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
  sectionTitle: { marginBottom: theme.spacing.sm },
  emptyCard: { alignItems: 'center', marginTop: theme.spacing.sm },
  emptyTitle: { marginTop: theme.spacing.md, marginBottom: theme.spacing.xs },
  emptyText: { textAlign: 'center' },
});
