import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { theme } from '../../theme';
import { DriverService } from '../../services/driverService';
import { ReviewService } from '../../services/reviewService';
import { ReferenceService } from '../../services/referenceService';
import { RateCardService } from '../../services/rateCardService';
import {
  DriverReviewSummaryResult,
  MIN_REVIEWS_FOR_SUMMARY,
  getOrRefreshDriverReviewSummary,
} from '../../services/aiSummaryService';
import { CustomerReference, DriverSummary, Review, StandardRateCard } from '../../types';
import { Avatar } from '../../components/Avatar';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BaseCard } from '../../components/BaseCard';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const DriverProfile = ({ route, navigation }: any) => {
  const { driverId, searchParams } = route.params;
  const [driver, setDriver] = useState<DriverSummary | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [references, setReferences] = useState<CustomerReference[]>([]);
  const [rateCard, setRateCard] = useState<StandardRateCard>(RateCardService.getCachedRateCard());
  const [reviewSummary, setReviewSummary] = useState<DriverReviewSummaryResult | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [contactRequested, setContactRequested] = useState<Record<string, boolean>>({});

  const { colors, isDark } = useAppTheme();
  const { t, language } = useLanguage();

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const [driverData, reviewList, refList, activeCard] = await Promise.all([
          DriverService.getDriverById(driverId),
          ReviewService.getDriverReviews(driverId),
          ReferenceService.getDriverReferences(driverId),
          RateCardService.getActiveRateCard(),
        ]);
        if (!active) return;
        if (driverData) setDriver(driverData);
        if (activeCard) setRateCard(activeCard);
        setReviews(reviewList);
        setReferences(refList);

        if (driverData && reviewList.length >= MIN_REVIEWS_FOR_SUMMARY) {
          setSummaryLoading(true);
          getOrRefreshDriverReviewSummary(driverData, reviewList, language)
            .then((summaryRes) => {
              if (active && summaryRes) {
                setReviewSummary(summaryRes);
              }
            })
            .catch(() => {})
            .finally(() => {
              if (active) setSummaryLoading(false);
            });
        } else {
          setReviewSummary(null);
        }
      } catch (e) {
        console.warn('Error loading driver profile details:', e);
      }
    };
    fetchData();
    return () => {
      active = false;
    };
  }, [driverId, language]);

  const handleRequestContact = async (ref: CustomerReference) => {
    const user = getAuth().currentUser;
    if (!user) {
      Alert.alert(t('authRequiredTitle'), t('pleaseLoginReference'));
      return;
    }

    try {
      await ReferenceService.requestReferenceContact({
        referenceId: ref.id,
        driverId,
        requesterCustomerId: user.uid,
        requesterName: user.displayName || t('prospectiveCustomer'),
      });
      setContactRequested((prev) => ({ ...prev, [ref.id]: true }));
      Alert.alert(
        t('contactRequestSentTitle'),
        t('referenceContactSentMsg', { name: ref.customerDisplayName })
      );
    } catch (e: any) {
      Alert.alert(t('error'), e.message || t('failedContactRequest'));
    }
  };

  if (!driver) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <BaseCard style={styles.headerCard}>
        <Avatar initials={driver.initials} photoUrl={driver.photoUrl} size={80} style={styles.avatar} />
        <Text style={[styles.name, { color: colors.textPrimary }]}>{driver.name}</Text>
        {driver.verificationStatus === 'verified' && (
          <Text style={[styles.verified, { color: colors.success }]}>✓ {t('verified')}</Text>
        )}
        
        <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>★ {driver.avgRating || '5.0'}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              {t('reviewsCountBadge', { count: reviews.length || driver.reviewCount || 0 })}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>
              {t('yearsShortVal', { years: driver.experienceYears })}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('yearsOfExp')}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.primary }]}>₹{driver.dailyRateLocal || 800}{t('perDay')}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('basicRatePerDay')}</Text>
          </View>
        </View>
      </BaseCard>

      <BaseCard>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('rateCardAndTerms')}</Text>
        <View style={{ marginTop: 4 }}>
          <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
            • {t('localDayRate')}: ₹{driver.dailyRateLocal || rateCard.dailyRateLocal}{t('perDay')}
          </Text>
          <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
            • {t('outstationDayRate')}: ₹{driver.dailyRateOutstation || rateCard.dailyRateOutstation}{t('perDay')}
          </Text>
          <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
            • {t('mandatoryFoodAllowanceTitle')}: ₹{rateCard.foodAllowancePerDay}{t('perDay')}
          </Text>
          {(driver.multiDayDailyRate || rateCard.multiDayDiscountDailyRate) ? (
            <Text style={[styles.bodyText, { color: colors.primary, fontWeight: '600' }]}>
              • {t('multiDayDailyRateLabel')}: ₹{driver.multiDayDailyRate || rateCard.multiDayDiscountDailyRate}{t('perDay')}
            </Text>
          ) : null}
          {(driver.extraHourRate || rateCard.extraHourRate) ? (
            <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
              • {t('extraHourRate')}: ₹{driver.extraHourRate || rateCard.extraHourRate}{t('perHr')} {t('extraHourMutuallyAgreed')}
            </Text>
          ) : null}
          {driver.advanceDepositRequired ? (
            <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
              • {t('advanceRequiredLabel')}: ₹{driver.advanceDepositRequired}
            </Text>
          ) : null}
          {driver.customTerms ? (
            <Text style={[styles.bodyText, { color: colors.textSecondary, fontStyle: 'italic', marginTop: 4 }]}>
              📝 "{driver.customTerms}"
            </Text>
          ) : null}
        </View>
        <Text style={[styles.disclaimer, { color: colors.textSecondary }]}>
          ({t('negotiateDisclaimer')})
        </Text>
      </BaseCard>

      <BaseCard>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('aboutSection')}</Text>
        <Text style={[styles.bodyText, { color: colors.textPrimary }]}>{driver.about || t('defaultDriverBio')}</Text>
      </BaseCard>

      {/* PREVIOUS CUSTOMER REFERENCES (UP TO 2) */}
      <BaseCard>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginBottom: 0 }]}>
            {t('previousCustomerReferences')}
          </Text>
          <Text style={{ fontSize: 11, color: colors.textSecondary }}>{t('maxTwoRefs')}</Text>
        </View>

        {references.length > 0 ? (
          references.map((ref) => (
            <View key={ref.id} style={[styles.referenceCard, { borderColor: colors.border, backgroundColor: isDark ? colors.surfaceVariant : '#F8FAFC' }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <Text style={[styles.refCustomerName, { color: colors.textPrimary }]}>
                  👤 {ref.customerDisplayName}
                </Text>
                <Text style={{ fontSize: 12, color: colors.primary, fontWeight: 'bold' }}>
                  ★ {ref.rating}.0
                </Text>
              </View>
              <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 6 }}>
                {t('tripCompletedMonthLabel', {
                  month:
                    ref.tripDateMonth && ref.tripDateMonth !== 'Invalid Date'
                      ? ref.tripDateMonth
                      : t('verifiedTrip'),
                })}
              </Text>
              <Text style={[styles.refQuote, { color: colors.textPrimary }]}>
                "{ref.quote}"
              </Text>
              <TouchableOpacity
                style={[
                  styles.contactRequestBtn,
                  { borderColor: colors.primary, backgroundColor: contactRequested[ref.id] ? colors.primary : 'transparent' },
                ]}
                onPress={() => handleRequestContact(ref)}
                disabled={contactRequested[ref.id]}
                activeOpacity={0.8}
              >
                <Text style={[styles.contactRequestBtnText, { color: contactRequested[ref.id] ? '#FFFFFF' : colors.primary }]}>
                  {contactRequested[ref.id] ? t('requestSentCheck') : t('requestInAppContact')}
                </Text>
              </TouchableOpacity>
            </View>
          ))
        ) : (
          <View style={[styles.newDriverCard, { backgroundColor: isDark ? colors.surfaceVariant : '#F0FDF4', borderColor: isDark ? colors.border : '#BBF7D0' }]}>
            <Text style={{ fontSize: 18, marginBottom: 4 }}>🌟</Text>
            <Text style={[styles.newDriverTitle, { color: isDark ? colors.textPrimary : '#166534' }]}>
              {t('newDriverWelcomeTitle') || 'Verified Driver — Ready for First Trips!'}
            </Text>
            <Text style={[styles.newDriverDesc, { color: isDark ? colors.textSecondary : '#166534' }]}>
              {t('newDriverWelcomeDesc') || 'This driver is verified and available for local and outstation trips. Previous customer references will appear here as trips are completed.'}
            </Text>
          </View>
        )}
      </BaseCard>

      {/* VERIFIED CUSTOMER REVIEWS */}
      <BaseCard>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          {t('customerReviews') || 'Customer Reviews'} ({reviews.length})
        </Text>

        {summaryLoading ? (
          <View
            style={[
              styles.aiSummaryCard,
              {
                backgroundColor: isDark ? colors.surfaceVariant : '#EEF2FF',
                borderColor: isDark ? colors.border : '#C7D2FE',
                flexDirection: 'row',
                alignItems: 'center',
              },
            ]}
          >
            <ActivityIndicator size="small" color={colors.primary} style={{ marginRight: 8 }} />
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>
              {t('loadingReviewSummary')}
            </Text>
          </View>
        ) : reviewSummary ? (
          <View
            style={[
              styles.aiSummaryCard,
              {
                backgroundColor: isDark
                  ? colors.surfaceVariant
                  : reviewSummary.source === 'gemini'
                    ? '#EEF2FF'
                    : '#F8FAFC',
                borderColor:
                  reviewSummary.source === 'gemini'
                    ? isDark ? colors.border : '#C7D2FE'
                    : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.aiSummaryTitle,
                {
                  color:
                    reviewSummary.source === 'gemini'
                      ? isDark ? colors.primary : '#3730A3'
                      : colors.textPrimary,
                },
              ]}
            >
              {reviewSummary.source === 'gemini'
                ? t('aiReviewSummaryTitle')
                : t('verifiedReviewHighlightsTitle')}
            </Text>
            <Text style={[styles.aiSummaryBody, { color: colors.textPrimary }]}>
              {reviewSummary.summary}
            </Text>
            <Text style={[styles.aiSummaryFooter, { color: colors.textSecondary }]}>
              {t('basedOnVerifiedTrips', { count: reviewSummary.reviewCount })}
            </Text>
          </View>
        ) : reviews.length > 0 && reviews.length < MIN_REVIEWS_FOR_SUMMARY ? (
          <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 8 }}>
            {t('summaryUnlocksAfterReviews', { min: MIN_REVIEWS_FOR_SUMMARY })}
          </Text>
        ) : null}

        {reviews.length > 0 ? (
          reviews.map((r) => (
            <View key={r.id} style={[styles.reviewRow, { borderBottomColor: colors.border }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontWeight: '600', color: colors.textPrimary }}>
                  {r.reviewerName || t('customerLabel')}
                </Text>
                <Text style={{ color: colors.primary, fontWeight: 'bold' }}>★ {r.rating}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2, marginBottom: 4 }}>
                <Text style={{ fontSize: 11, color: colors.success, fontWeight: '600' }}>
                  ✓ {t('verifiedTrip') || 'Verified Trip'}
                </Text>
                <Text style={{ fontSize: 11, color: colors.textSecondary, marginLeft: 8 }}>
                  {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ''}
                </Text>
              </View>
              {r.reviewText ? (
                <Text style={[styles.reviewText, { color: colors.textPrimary }]}>{r.reviewText}</Text>
              ) : null}
            </View>
          ))
        ) : (
          <Text style={[styles.bodyText, { color: colors.textSecondary, fontStyle: 'italic' }]}>
            {t('noReviewsYet') || 'No reviews yet for this driver.'}
          </Text>
        )}
      </BaseCard>

      <View style={styles.footer}>
        <PrimaryButton 
          title={t('bookThisDriver')} 
          onPress={() => navigation.navigate('BookingReview', { driver, searchParams })}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerCard: { alignItems: 'center', paddingTop: theme.spacing.xl },
  avatar: { marginBottom: theme.spacing.md },
  name: { fontSize: 24, fontWeight: '700' },
  verified: { fontWeight: 'bold', marginTop: theme.spacing.xs, marginBottom: theme.spacing.lg },
  statsRow: { flexDirection: 'row', width: '100%', borderTopWidth: 1, paddingTop: theme.spacing.md },
  statBox: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 16, fontWeight: 'bold' },
  statLabel: { fontSize: 12, marginTop: 4 },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: theme.spacing.sm },
  bodyText: { lineHeight: 22, fontSize: 14 },
  disclaimer: { fontSize: 11, fontStyle: 'italic', marginTop: theme.spacing.sm },
  referenceCard: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
  },
  refCustomerName: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  refQuote: {
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 18,
    marginBottom: 8,
  },
  contactRequestBtn: {
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignSelf: 'flex-start',
  },
  contactRequestBtnText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  newDriverCard: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    marginVertical: 4,
  },
  newDriverTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  newDriverDesc: {
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  reviewRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  reviewText: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  aiSummaryCard: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
  },
  aiSummaryTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  aiSummaryBody: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 6,
  },
  aiSummaryFooter: {
    fontSize: 11,
    fontWeight: '600',
  },
  footer: { marginTop: theme.spacing.md, marginBottom: theme.spacing.xxl },
});