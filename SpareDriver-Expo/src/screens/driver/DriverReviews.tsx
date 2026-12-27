import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MessageSquareText, Star } from 'lucide-react-native';
import { theme } from '../../theme';
import { EmptyState, LoadFailedState } from '../../components/EmptyState';
import { ScreenHero } from '../../components/ScreenHero';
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
  const [loadFailed, setLoadFailed] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const fetchReviews = async () => {
    const uid = getAuth().currentUser?.uid;
    if (uid) {
      try {
        const data = await ReviewService.getDriverReviews(uid, { throwOnError: true });
        setReviews(data);
        setLoadFailed(false);
      } catch (err) {
        console.warn('Error fetching driver reviews:', err);
        setLoadFailed(true);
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

  if (loadFailed && reviews.length === 0) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <LoadFailedState onRetry={onRefresh} />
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
      <ScreenHero
        icon={Star}
        title={`${getRatingLabel(rating, t('ratingNewLabel'))}${rating.reviewCount > 0 ? ` ${t('d6b_ratingOutOf')}` : ''}`}
        subtitle={`${reviews.length} ${reviews.length === 1 ? t('verifiedReviewSingular') : t('verifiedReviewPlural')}`}
        testID="reviews-hero"
      >
        <View style={styles.heroStars}>
          <StarRow rating={rating.avgRating} size={22} />
        </View>
        <Text style={[styles.heroHint, { color: colors.textOnHeroMuted }]}>{t('s2ReviewsHow')}</Text>
      </ScreenHero>

      <Text style={[theme.typography.heading, styles.sectionTitle, { color: colors.textPrimary }]}>
        {t('recentFeedback')}
      </Text>

      {reviews.length === 0 ? (
        <EmptyState
          icon={MessageSquareText}
          tone="accent"
          title={t('noReviewsYet')}
          body={t('noReviewsEmptyDesc')}
          actionLabel={t('s2SeeRequests')}
          onAction={() => navigation.navigate('DriverMainTabs', { screen: 'Requests' })}
          testID="reviews-empty"
        />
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
  heroStars: { marginTop: theme.spacing.md },
  heroHint: { ...theme.typography.small, marginTop: theme.spacing.sm },
  sectionTitle: { marginBottom: theme.spacing.sm },
});
