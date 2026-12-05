import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';
import { ReviewService } from '../../services/reviewService';
import { Review } from '../../types';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const DriverReviews = ({ navigation }: any) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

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
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  const averageRating = reviews.length > 0
    ? (reviews.reduce((acc, r) => acc + (r.rating || 5), 0) / reviews.length).toFixed(1)
    : '5.0';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* SUMMARY BANNER */}
      <BaseCard style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.summaryRow}>
          <View>
            <Text style={[styles.summaryTitle, { color: colors.textPrimary }]}>{t('customerReviews')}</Text>
            <Text style={[styles.summarySub, { color: colors.textSecondary }]}>
              {reviews.length} {reviews.length === 1 ? t('verifiedReviewSingular') : t('verifiedReviewPlural')}
            </Text>
          </View>
          <View style={[styles.scoreBadge, { backgroundColor: isDark ? colors.surfaceVariant : '#FEF3C7' }]}>
            <Text style={styles.scoreStar}>★</Text>
            <Text style={[styles.scoreText, { color: isDark ? '#FDE68A' : '#B45309' }]}>
              {averageRating}
            </Text>
          </View>
        </View>
      </BaseCard>

      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('recentFeedback')}</Text>

      {reviews.length === 0 ? (
        <BaseCard style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={styles.emptyIcon}>⭐</Text>
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{t('noReviewsYet')}</Text>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            {t('noReviewsEmptyDesc')}
          </Text>
        </BaseCard>
      ) : (
        reviews.map((review) => {
          const ratingStars = '★'.repeat(Math.max(1, Math.min(5, Math.round(review.rating || 5)))) +
            '☆'.repeat(Math.max(0, 5 - Math.max(1, Math.min(5, Math.round(review.rating || 5)))));

          const formattedDate = review.createdAt
            ? new Date(review.createdAt).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })
            : t('recentLabel');

          return (
            <BaseCard
              key={review.id}
              style={[
                styles.reviewCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.reviewHeader}>
                <View style={styles.reviewerInfo}>
                  <View style={[styles.avatarCircle, { backgroundColor: isDark ? colors.surfaceVariant : '#E2E8F0' }]}>
                    <Text style={[styles.avatarText, { color: colors.primary }]}>
                      {(review.reviewerName || t('customerLabel')).substring(0, 1).toUpperCase()}
                    </Text>
                  </View>
                  <View>
                    <Text style={[styles.reviewerName, { color: colors.textPrimary }]}>
                      {review.reviewerName || t('verifiedCustomerLabel')}
                    </Text>
                    <Text style={[styles.reviewDate, { color: colors.textSecondary }]}>
                      {formattedDate}
                    </Text>
                  </View>
                </View>
                <Text style={styles.starText}>{ratingStars}</Text>
              </View>

              <Text style={[styles.reviewBody, { color: colors.textPrimary }]}>
                {review.reviewText && review.reviewText.trim()
                  ? review.reviewText
                  : t('starRatingWithoutComment')}
              </Text>
            </BaseCard>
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
  loadingText: { marginTop: 12, fontSize: 14 },
  summaryCard: { borderWidth: 1, marginBottom: theme.spacing.md, padding: theme.spacing.md },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryTitle: { fontSize: 18, fontWeight: 'bold' },
  summarySub: { fontSize: 13, marginTop: 2 },
  scoreBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  scoreStar: { color: '#F59E0B', fontSize: 16, marginRight: 4 },
  scoreText: { fontSize: 16, fontWeight: 'bold' },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: theme.spacing.sm, marginTop: theme.spacing.xs },
  reviewCard: { borderWidth: 1, marginBottom: theme.spacing.sm, padding: theme.spacing.md },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  reviewerInfo: { flexDirection: 'row', alignItems: 'center' },
  avatarCircle: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  avatarText: { fontWeight: 'bold', fontSize: 14 },
  reviewerName: { fontSize: 14, fontWeight: 'bold' },
  reviewDate: { fontSize: 11, marginTop: 2 },
  starText: { color: '#F59E0B', letterSpacing: 2, fontSize: 14 },
  reviewBody: { fontSize: 13, lineHeight: 20 },
  emptyCard: { borderWidth: 1, padding: theme.spacing.xl, alignItems: 'center', marginTop: 20 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 6 },
  emptyText: { fontSize: 13, textAlign: 'center', lineHeight: 18 },
});
