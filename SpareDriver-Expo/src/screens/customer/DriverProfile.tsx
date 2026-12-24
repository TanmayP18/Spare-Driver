import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BadgeCheck,
  BarChart3,
  Briefcase,
  CheckCircle2,
  FileCheck2,
  Lock,
  MapPin,
  MessageSquareQuote,
  Route,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { DriverService } from '../../services/driverService';
import { ReviewService } from '../../services/reviewService';
import { ReferenceService } from '../../services/referenceService';
import { RateCardService } from '../../services/rateCardService';
import { PreferredDriversService } from '../../services/preferredDriversService';
import { PreferredDriverHeart } from '../../components/PreferredDriverHeart';
import { DriverSkillBadgesRow } from '../../components/DriverSkillBadgesRow';
import { isNonSmokerBadgeSuspended } from '../../utils/driverSkillBadgesUtils';
import {
  DriverReviewSummaryResult,
  MIN_REVIEWS_FOR_SUMMARY,
  getOrRefreshDriverReviewSummary,
} from '../../services/aiSummaryService';
import { CustomerReference, DriverSummary, Review, StandardRateCard } from '../../types';
import { formatCurrency } from '../../utils/pricingUtils';
import { getAdminMinRates, resolveDriverRateCard } from '../../utils/rateCardUtils';
import { formatRating } from '../../utils/formatters';
import { Avatar } from '../../components/Avatar';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { SectionHeader } from '../../components/SectionHeader';
import { estimateSubLabel, estimateTripFromSearchParams } from '../../utils/tripEstimate';
import { TierPill, AiRecommendedPill } from '../../components/ReputationCard';
import { buildReputationInput, computeReputation } from '../../utils/reputationEngine';
import { computeDriverRecommendation } from '../../utils/driverRecommendationUtils';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

const STAR_COUNT = 5;

export const DriverProfile = ({ route, navigation }: any) => {
  const { driverId, searchParams } = route.params;
  const [driver, setDriver] = useState<DriverSummary | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [references, setReferences] = useState<CustomerReference[]>([]);
  const [rateCard, setRateCard] = useState<StandardRateCard>(RateCardService.getCachedRateCard());
  const [reviewSummary, setReviewSummary] = useState<DriverReviewSummaryResult | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [contactRequested, setContactRequested] = useState<Record<string, boolean>>({});
  const [isPreferred, setIsPreferred] = useState(false);
  const [prefBusy, setPrefBusy] = useState(false);

  const { colors } = useAppTheme();
  const { t, language } = useLanguage();
  const insets = useSafeAreaInsets();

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
        const uid = getAuth().currentUser?.uid;
        if (uid) {
          PreferredDriversService.getPreferredDriverIds(uid)
            .then((ids) => {
              if (active) setIsPreferred(ids.includes(driverId));
            })
            .catch(() => {});
        }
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
      appAlert(t('authRequiredTitle'), t('pleaseLoginReference'), undefined, { variant: 'warning' });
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
      appAlert(
        t('contactRequestSentTitle'),
        t('referenceContactSentMsg', { name: ref.customerDisplayName }),
        undefined,
        { variant: 'success' }
      );
    } catch (e: any) {
      appAlert(t('error'), e.message || t('failedContactRequest'), undefined, { variant: 'danger' });
    }
  };

  if (!driver) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const isVerified = driver.verificationStatus === 'verified';
  const reputationTier = computeReputation(buildReputationInput(driver)).tier;
  const aiRec = computeDriverRecommendation(driver, { radiusKm: 10 });
  const aiReason = aiRec.isAiRecommended ? t(aiRec.reasonKey as any, aiRec.reasonParams) : '';
  const locality = driver.baseLocation?.area || driver.serviceArea || '';
  const vehicleClasses = driver.dlVehicleClasses || [];
  const reviewTotal = reviews.length || driver.reviewCount || 0;
  // Same live estimate as DriverCard and BookingReview (customer's TripRequirements + driver's resolved rates).
  const resolvedRates = resolveDriverRateCard(driver, getAdminMinRates(rateCard));
  const estimate = estimateTripFromSearchParams(searchParams, rateCard, driver);
  const estimateLabelKey = estimateSubLabel(estimate);
  const estimateLabel = t(estimateLabelKey.key as any, estimateLabelKey.params);

  const renderStars = (rating: number, size = 14) => (
    <View style={styles.starRow}>
      {Array.from({ length: STAR_COUNT }).map((_, i) => {
        const filled = i < Math.round(rating);
        const tint = filled ? colors.starActive : colors.border;
        return <Star key={i} size={size} color={tint} fill={filled ? tint : 'transparent'} />;
      })}
    </View>
  );

  const rateRows: { key: string; label: string; value: string; highlight?: boolean; note?: string }[] = [
    {
      key: 'local',
      label: t('localDayRate'),
      value: `${formatCurrency(resolvedRates.local)}${t('perDay')}`,
    },
    {
      key: 'outstation',
      label: t('outstationDayRate'),
      value: `${formatCurrency(resolvedRates.outstation)}${t('perDay')}`,
    },
    {
      key: 'food',
      label: t('mandatoryFoodAllowanceTitle'),
      value: `${formatCurrency(rateCard.foodAllowancePerDay)}${t('perDay')}`,
    },
  ];
  const multiDay = resolvedRates.multiDay;
  if (multiDay) {
    rateRows.push({
      key: 'multiDay',
      label: t('multiDayDailyRateLabel'),
      value: `${formatCurrency(multiDay)}${t('perDay')}`,
      highlight: true,
    });
  }
  const extraHour = driver.extraHourRate || rateCard.extraHourRate;
  if (extraHour) {
    rateRows.push({
      key: 'extraHour',
      label: t('extraHourRate'),
      value: `${formatCurrency(extraHour)}${t('perHr')}`,
      note: t('extraHourMutuallyAgreed'),
    });
  }
  if (driver.advanceDepositRequired) {
    rateRows.push({
      key: 'advance',
      label: t('advanceRequiredLabel'),
      value: formatCurrency(driver.advanceDepositRequired),
    });
  }

  const showBeFirst = driver.reviewCount === 0 && reviews.length === 0;
  const isGemini = reviewSummary?.source === 'gemini';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* HERO */}
        <AppCard variant="elevated" padding="lg" style={styles.heroCard}>
          <View style={styles.avatarWrap}>
            <View
              style={[
                styles.avatarRing,
                { borderColor: isVerified ? colors.success : colors.borderSubtle },
              ]}
            >
              <Avatar initials={driver.initials} name={driver.name} photoUrl={driver.photoUrl} size={88} />
            </View>
            {isVerified && (
              <View
                style={[
                  styles.verifiedBadge,
                  { backgroundColor: colors.success, borderColor: colors.surface },
                ]}
                accessibilityLabel={t('verified')}
              >
                <ShieldCheck size={14} color={colors.textOnPrimary} />
              </View>
            )}
          </View>

          <Text style={[styles.heroName, { color: colors.textPrimary }]} numberOfLines={2}>
            {driver.name}
          </Text>

          <View style={styles.heroPillRow}>
            {isVerified && (
              <View style={[styles.verifiedPill, { backgroundColor: colors.successSoft }]}>
                <BadgeCheck size={14} color={colors.successSoftText} />
                <Text style={[styles.verifiedPillText, { color: colors.successSoftText }]}>
                  {t('verified')}
                </Text>
              </View>
            )}
            <TierPill tier={reputationTier} />
            {aiRec.isAiRecommended && <AiRecommendedPill />}
          </View>
          <View style={{ marginTop: theme.spacing.sm, width: '100%' }}>
            <DriverSkillBadgesRow
              skillProfile={driver.skillProfile}
              endorsedBadges={driver.endorsedBadges}
              nonSmokerSuspended={isNonSmokerBadgeSuspended(reviews, driver.nonSmokerAdminClearedAt).suspended}
              carContext={
                searchParams
                  ? {
                      carModel: searchParams.carModel,
                      transmission: searchParams.transmission,
                      vehicleType: searchParams.vehicleType,
                    }
                  : undefined
              }
              showMismatchBanner={Boolean(searchParams)}
              maxVisible={8}
            />
          </View>
          <View style={{ marginTop: theme.spacing.sm }}>
            <PreferredDriverHeart
              saved={isPreferred}
              disabled={prefBusy}
              testID="driver-profile-heart"
              onPress={async () => {
                const uid = getAuth().currentUser?.uid;
                if (!uid || prefBusy) return;
                setPrefBusy(true);
                try {
                  const res = await PreferredDriversService.togglePreferredDriver(uid, driverId);
                  setIsPreferred(res.saved);
                } catch (err: any) {
                  appAlert(t('error'), err?.message || t('prefDriverSaveFailed'), undefined, { variant: 'warning' });
                } finally {
                  setPrefBusy(false);
                }
              }}
            />
          </View>
          {aiReason ? (
            <Text style={[styles.aiReason, { color: colors.textSecondary }]} numberOfLines={2}>
              {aiReason}
            </Text>
          ) : null}

          {locality ? (
            <View style={styles.localityRow}>
              <MapPin size={14} color={colors.textSecondary} />
              <Text style={[styles.localityText, { color: colors.textSecondary }]} numberOfLines={1}>
                {locality}
              </Text>
            </View>
          ) : null}

          {vehicleClasses.length > 0 && (
            <View style={styles.chipWrap}>
              {vehicleClasses.map((cls) => (
                <View
                  key={cls}
                  style={[
                    styles.chip,
                    { backgroundColor: colors.surfaceSunken, borderColor: colors.borderSubtle },
                  ]}
                >
                  <Text style={[styles.chipText, { color: colors.textPrimary }]}>{cls}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={[styles.heroDivider, { backgroundColor: colors.borderSubtle }]} />

          <Text style={[styles.bioLabel, { color: colors.textSecondary }]}>{t('aboutSection')}</Text>
          <Text style={[styles.bioText, { color: colors.textPrimary }]}>
            {driver.about || t('defaultDriverBio')}
          </Text>
        </AppCard>

        {/* KPI TILES */}
        <View style={styles.kpiRow}>
          <AppCard variant="outlined" padding="md" style={styles.kpiTile}>
            <IconBadge icon={Route} tone="primary" size="sm" />
            <Text style={[styles.kpiValue, theme.tabularNums, { color: colors.textPrimary }]} numberOfLines={1}>
              {driver.completedTrips ?? 0}
            </Text>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]} numberOfLines={2}>
              {t('completedTrips')}
            </Text>
          </AppCard>
          <AppCard variant="outlined" padding="md" style={styles.kpiTile}>
            <IconBadge icon={Star} tone="warning" size="sm" />
            <View style={styles.kpiValueRow}>
              <Star size={14} color={colors.starActive} fill={colors.starActive} />
              <Text style={[styles.kpiValue, theme.tabularNums, { color: colors.textPrimary }]} numberOfLines={1}>
                {(driver.reviewCount || 0) > 0 ? formatRating(driver.avgRating) : t('ratingNewLabel')}
              </Text>
            </View>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]} numberOfLines={2}>
              {(driver.reviewCount || 0) > 0 ? t('drv4_avgRating') : t('noReviewsYet')}
            </Text>
            <Text style={[styles.kpiMeta, theme.tabularNums, { color: colors.textSecondary }]} numberOfLines={1}>
              {t('reviewsCountBadge', { count: reviewTotal })}
            </Text>
          </AppCard>
          <AppCard variant="outlined" padding="md" style={styles.kpiTile}>
            <IconBadge icon={Briefcase} tone="info" size="sm" />
            <Text style={[styles.kpiValue, theme.tabularNums, { color: colors.textPrimary }]} numberOfLines={1}>
              {t('yearsShortVal', { years: driver.experienceYears })}
            </Text>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]} numberOfLines={2}>
              {t('yearsOfExp')}
            </Text>
          </AppCard>
        </View>

        {/* AI REVIEW SUMMARY */}
        {summaryLoading ? (
          <AppCard variant="tinted" padding="md" style={[styles.section, { backgroundColor: colors.primarySoft }]}>
            <View style={styles.inlineRow}>
              <ActivityIndicator size="small" color={colors.primarySoftText} />
              <Text style={[styles.summaryMeta, { color: colors.primarySoftText }]}>
                {t('loadingReviewSummary')}
              </Text>
            </View>
          </AppCard>
        ) : reviewSummary ? (
          <AppCard variant="tinted" padding="md" style={[styles.section, { backgroundColor: colors.primarySoft }]}>
            <View style={styles.inlineRow}>
              {isGemini ? (
                <Sparkles size={18} color={colors.primarySoftText} />
              ) : (
                <BarChart3 size={18} color={colors.primarySoftText} />
              )}
              <Text style={[styles.summaryTitle, { color: colors.primarySoftText }]}>
                {isGemini ? t('aiReviewSummaryTitle') : t('verifiedReviewHighlightsTitle')}
              </Text>
            </View>
            <Text style={[styles.summaryBody, { color: colors.primarySoftText }]}>
              {reviewSummary.summary}
            </Text>
            <View style={[styles.summaryFooter, { borderTopColor: colors.borderSubtle }]}>
              <CheckCircle2 size={14} color={colors.primarySoftText} />
              <Text style={[styles.summaryMeta, theme.tabularNums, { color: colors.primarySoftText }]}>
                {t('basedOnVerifiedTrips', { count: reviewSummary.reviewCount })}
              </Text>
            </View>
          </AppCard>
        ) : reviews.length > 0 && reviews.length < MIN_REVIEWS_FOR_SUMMARY ? (
          <View style={[styles.section, styles.inlineRow]}>
            <Sparkles size={14} color={colors.textSecondary} />
            <Text style={[styles.summaryMeta, { color: colors.textSecondary }]}>
              {t('summaryUnlocksAfterReviews', { min: MIN_REVIEWS_FOR_SUMMARY })}
            </Text>
          </View>
        ) : null}

        {/* RATE CARD */}
        <SectionHeader title={t('rateCardAndTerms')} style={styles.sectionHeader} />
        <AppCard variant="outlined" padding="md" style={styles.section}>
          {rateRows.map((row, idx) => (
            <View
              key={row.key}
              style={[
                styles.rateRow,
                idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle },
              ]}
            >
              <View style={styles.rateLabelCol}>
                <Text
                  style={[
                    styles.rateLabel,
                    { color: row.highlight ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {row.label}
                </Text>
                {row.note ? (
                  <Text style={[styles.rateNote, { color: colors.textSecondary }]}>{row.note}</Text>
                ) : null}
              </View>
              <Text
                style={[
                  styles.rateValue,
                  theme.tabularNums,
                  { color: row.highlight ? colors.primary : colors.textPrimary },
                ]}
              >
                {row.value}
              </Text>
            </View>
          ))}
          {driver.customTerms ? (
            <View style={[styles.termsBox, { backgroundColor: colors.surfaceSunken }]}>
              <MessageSquareQuote size={16} color={colors.textSecondary} />
              <Text style={[styles.termsText, { color: colors.textPrimary }]}>
                {`"${driver.customTerms}"`}
              </Text>
            </View>
          ) : null}
          <Text style={[styles.disclaimer, { color: colors.textSecondary }]}>
            {t('negotiateDisclaimer')}
          </Text>
        </AppCard>

        {/* TRUST STRIP */}
        <AppCard variant="outlined" padding="md" style={styles.section}>
          <View style={styles.trustRow}>
            <View style={styles.trustItem}>
              <IconBadge icon={Lock} tone="success" size="sm" />
              <Text style={[styles.trustText, { color: colors.textPrimary }]}>
                {t('drv4_zeroAadhaar')}
              </Text>
            </View>
            <View style={[styles.trustDivider, { backgroundColor: colors.borderSubtle }]} />
            <View style={styles.trustItem}>
              <IconBadge icon={FileCheck2} tone={isVerified ? 'success' : 'neutral'} size="sm" />
              <Text style={[styles.trustText, { color: colors.textPrimary }]}>
                {isVerified ? t('drv4_dlVerified') : t('drv4_dlPending')}
              </Text>
            </View>
          </View>
        </AppCard>

        {/* REFERENCES */}
        <SectionHeader
          title={t('previousCustomerReferences')}
          subtitle={t('maxTwoRefs')}
          style={styles.sectionHeader}
        />
        {references.length > 0 ? (
          references.map((ref) => {
            const requested = !!contactRequested[ref.id];
            return (
              <AppCard key={ref.id} variant="outlined" padding="md" style={styles.listCard}>
                <View style={styles.cardHeaderRow}>
                  <IconBadge icon={UserRound} tone="neutral" size="sm" />
                  <View style={styles.cardHeaderText}>
                    <Text style={[styles.cardName, { color: colors.textPrimary }]} numberOfLines={1}>
                      {ref.customerDisplayName}
                    </Text>
                    <Text style={[styles.cardMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                      {t('tripCompletedMonthLabel', {
                        month:
                          ref.tripDateMonth && ref.tripDateMonth !== 'Invalid Date'
                            ? ref.tripDateMonth
                            : t('verifiedTrip'),
                      })}
                    </Text>
                  </View>
                  {renderStars(ref.rating)}
                </View>
                <Text style={[styles.quoteText, { color: colors.textPrimary }]}>{`"${ref.quote}"`}</Text>
                <Pressable
                  onPress={() => handleRequestContact(ref)}
                  disabled={requested}
                  hitSlop={theme.hitSlop}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: requested }}
                  style={({ pressed }) => [
                    styles.contactBtn,
                    {
                      borderColor: requested ? colors.successSoft : colors.primary,
                      backgroundColor: requested ? colors.successSoft : 'transparent',
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  {requested && <CheckCircle2 size={14} color={colors.successSoftText} />}
                  <Text
                    style={[
                      styles.contactBtnText,
                      { color: requested ? colors.successSoftText : colors.primary },
                    ]}
                  >
                    {requested ? t('requestSentCheck') : t('requestInAppContact')}
                  </Text>
                </Pressable>
              </AppCard>
            );
          })
        ) : (
          <AppCard variant="tinted" padding="md" style={[styles.section, { backgroundColor: colors.successSoft }]}>
            <View style={styles.emptyRow}>
              <IconBadge icon={ShieldCheck} tone="success" size="md" />
              <View style={styles.emptyText}>
                <Text style={[styles.emptyTitle, { color: colors.successSoftText }]}>
                  {t('newDriverWelcomeTitle')}
                </Text>
                <Text style={[styles.emptyDesc, { color: colors.successSoftText }]}>
                  {t('newDriverWelcomeDesc')}
                </Text>
              </View>
            </View>
          </AppCard>
        )}

        {/* REVIEWS */}
        <SectionHeader
          title={`${t('customerReviews')} (${reviews.length})`}
          style={styles.sectionHeader}
        />
        {reviews.length > 0 ? (
          reviews.map((r) => (
            <AppCard key={r.id} variant="outlined" padding="md" style={styles.listCard}>
              <View style={styles.cardHeaderRow}>
                <Avatar name={r.reviewerName || t('customerLabel')} size={36} />
                <View style={styles.cardHeaderText}>
                  <Text style={[styles.cardName, { color: colors.textPrimary }]} numberOfLines={1}>
                    {r.reviewerName || t('customerLabel')}
                  </Text>
                  {r.createdAt ? (
                    <Text style={[styles.cardMeta, theme.tabularNums, { color: colors.textSecondary }]}>
                      {new Date(r.createdAt).toLocaleDateString()}
                    </Text>
                  ) : null}
                </View>
                {renderStars(r.rating)}
              </View>
              <View style={[styles.verifiedTripBadge, { backgroundColor: colors.successSoft }]}>
                <CheckCircle2 size={12} color={colors.successSoftText} />
                <Text style={[styles.verifiedTripText, { color: colors.successSoftText }]}>
                  {t('verifiedTrip')}
                </Text>
              </View>
              {r.reviewText ? (
                <Text style={[styles.reviewText, { color: colors.textPrimary }]}>{r.reviewText}</Text>
              ) : null}
            </AppCard>
          ))
        ) : (
          <AppCard variant="outlined" padding="md" style={styles.section}>
            <View style={styles.emptyRow}>
              <IconBadge icon={Star} tone="warning" size="md" />
              <Text style={[styles.emptyDesc, styles.emptyText, { color: colors.textSecondary }]}>
                {showBeFirst ? t('drv4_beFirstReview') : t('noReviewsYet')}
              </Text>
            </View>
          </AppCard>
        )}
      </ScrollView>

      {/* PINNED CTA */}
      <View
        style={[
          styles.ctaBar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom + theme.spacing.sm,
          },
        ]}
      >
        <View style={styles.ctaPriceCol}>
          <Text style={[styles.ctaLabel, { color: colors.textSecondary }]} numberOfLines={1}>
            {estimateLabel}
          </Text>
          <View style={styles.ctaPriceRow}>
            <Text style={[styles.ctaPrice, theme.tabularNums, { color: colors.textPrimary }]} numberOfLines={1}>
              {formatCurrency(estimate.total)}
            </Text>
          </View>
        </View>
        <PrimaryButton
          title={t('bookThisDriver')}
          onPress={() => navigation.navigate('BookingReview', { driver, searchParams })}
          style={styles.ctaButton}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  section: { marginBottom: theme.spacing.md },
  sectionHeader: { marginTop: theme.spacing.sm, marginBottom: theme.spacing.sm },

  heroCard: { alignItems: 'center', marginBottom: theme.spacing.md },
  avatarWrap: { marginBottom: theme.spacing.md },
  avatarRing: { borderWidth: 3, borderRadius: 999, padding: 3 },
  verifiedBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroName: { ...theme.typography.title, textAlign: 'center' },
  heroPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  aiReason: { ...theme.typography.small, textAlign: 'center', marginTop: theme.spacing.xs },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    flexShrink: 0,
  },
  verifiedPillText: { ...theme.typography.label },
  localityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.sm,
    maxWidth: '100%',
  },
  localityText: { ...theme.typography.bodyMd, flexShrink: 1 },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.md,
  },
  chip: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
  },
  chipText: { ...theme.typography.micro },
  heroDivider: { alignSelf: 'stretch', height: 1, marginVertical: theme.spacing.md },
  bioLabel: { ...theme.typography.label, alignSelf: 'flex-start', marginBottom: theme.spacing.xs },
  bioText: { ...theme.typography.bodyMd, alignSelf: 'stretch' },

  kpiRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  kpiTile: { flex: 1, alignItems: 'flex-start', gap: theme.spacing.xs },
  kpiValueRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  kpiValue: { ...theme.typography.heading },
  kpiLabel: { ...theme.typography.small },
  kpiMeta: { ...theme.typography.micro },

  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  summaryTitle: { ...theme.typography.subheading, flex: 1 },
  summaryBody: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },
  summaryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  summaryMeta: { ...theme.typography.small, flexShrink: 1 },

  rateRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
  },
  rateLabelCol: { flex: 1 },
  rateLabel: { ...theme.typography.bodyMd },
  rateNote: { ...theme.typography.micro, marginTop: theme.spacing.xxs },
  rateValue: { ...theme.typography.subheading, flexShrink: 0 },
  termsBox: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    marginTop: theme.spacing.sm,
  },
  termsText: { ...theme.typography.bodyMd, fontStyle: 'italic', flex: 1 },
  disclaimer: { ...theme.typography.small, marginTop: theme.spacing.sm },

  trustRow: { flexDirection: 'row', alignItems: 'center' },
  trustItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  trustDivider: { width: 1, alignSelf: 'stretch', marginHorizontal: theme.spacing.sm },
  trustText: { ...theme.typography.small, flex: 1 },

  listCard: { marginBottom: theme.spacing.sm },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  cardHeaderText: { flex: 1 },
  cardName: { ...theme.typography.subheading },
  cardMeta: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  starRow: { flexDirection: 'row', gap: theme.spacing.xxs, flexShrink: 0 },
  quoteText: { ...theme.typography.bodyMd, fontStyle: 'italic', marginTop: theme.spacing.sm },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    borderWidth: 1,
    borderRadius: theme.radii.pill,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    marginTop: theme.spacing.md,
    minHeight: 36,
  },
  contactBtnText: { ...theme.typography.label },
  verifiedTripBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    marginTop: theme.spacing.sm,
  },
  verifiedTripText: { ...theme.typography.micro },
  reviewText: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },

  emptyRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  emptyText: { flex: 1 },
  emptyTitle: { ...theme.typography.subheading },
  emptyDesc: { ...theme.typography.small, marginTop: theme.spacing.xxs },

  ctaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  ctaPriceCol: { flexShrink: 1 },
  ctaLabel: { ...theme.typography.micro },
  ctaPriceRow: { flexDirection: 'row', alignItems: 'baseline', gap: theme.spacing.xxs },
  ctaPrice: { ...theme.typography.heading, flexShrink: 0 },
  ctaButton: { flex: 1 },
});
