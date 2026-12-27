import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { actionErrorKey } from '../../utils/actionErrorText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BadgeCheck,
  BarChart3,
  Briefcase,
  CheckCircle2,
  FileCheck2,
  MapPin,
  MessageSquareQuote,
  Route,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
} from 'lucide-react-native';
import { makeShadow, theme } from '../../theme';
import { DriverService } from '../../services/driverService';
import { ReviewService } from '../../services/reviewService';
import { ReferenceService } from '../../services/referenceService';
import { useLiveRateCard } from '../../hooks/useLiveRateCard';
import { PreferredDriversService } from '../../services/preferredDriversService';
import { PreferredDriverHeart } from '../../components/PreferredDriverHeart';
import { DriverSkillBadgesRow } from '../../components/DriverSkillBadgesRow';
import { TrustPassportChip } from '../../components/DriverTrustPassportModal';
import { OutstationClearedBadge } from '../../components/OutstationClearedBadge';
import { OutstationGateService } from '../../services/outstationGateService';
import { isNonSmokerBadgeSuspended } from '../../utils/driverSkillBadgesUtils';
import {
  DriverReviewSummaryResult,
  MIN_REVIEWS_FOR_SUMMARY,
  getOrRefreshDriverReviewSummary,
} from '../../services/aiSummaryService';
import { CustomerReference, DriverSummary, Review } from '../../types';
import { formatCurrency } from '../../utils/pricingUtils';
import { buildDailyRateTiers, RateTierKey } from '../../utils/rateCardUtils';
import { getRatingLabel } from '../../utils/driverReviewRatings';
import { DriverReviewCard, StarRow } from '../../components/DriverReviewCard';
import { Avatar } from '../../components/Avatar';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AppCard } from '../../components/AppCard';
import { GradientSurface } from '../../components/GradientSurface';
import { IconBadge } from '../../components/IconBadge';
import { SectionHeader } from '../../components/SectionHeader';
import { LoadState } from '../../components/SettingsPage';
import { TierPill, AiRecommendedPill } from '../../components/ReputationCard';
import { buildReputationInput, computeReputation } from '../../utils/reputationEngine';
import { computeDriverRecommendation } from '../../utils/driverRecommendationUtils';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

/** The newest few are enough to decide; the rest are one tap away. */
const REVIEWS_SHOWN_FIRST = 3;

export const DriverProfile = ({ route, navigation }: any) => {
  const [showAllReviews, setShowAllReviews] = useState(false);
  const { driverId, searchParams } = route.params;
  const [driver, setDriver] = useState<DriverSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [references, setReferences] = useState<CustomerReference[]>([]);
  const rateCard = useLiveRateCard();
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
      setFailed(false);
      try {
        const [driverData, reviewList, refList] = await Promise.all([
          DriverService.getDriverById(driverId),
          ReviewService.getDriverReviews(driverId),
          ReferenceService.getDriverReferences(driverId),
        ]);
        if (!active) return;
        if (driverData) {
          const [gated] = await OutstationGateService.withEligibility([driverData]);
          if (!active) return;
          setDriver(gated);
        } else {
          setFailed(true);
        }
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
        if (active) setFailed(true);
      }
    };
    fetchData();
    return () => {
      active = false;
    };
  }, [driverId, language, loadAttempt]);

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
    } catch (e) {
      appAlert(t('error'), t(actionErrorKey(e, 'failedContactRequest')), undefined, { variant: 'danger' });
    }
  };

  if (!driver) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {failed ? (
          <LoadState failed onRetry={() => setLoadAttempt((n) => n + 1)} />
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
      </View>
    );
  }

  const isVerified = driver.verificationStatus === 'verified';
  const isUnreviewedVerifiedDriver = isVerified && references.length === 0 && reviews.length === 0;
  const reputationTier = computeReputation(buildReputationInput(driver)).tier;
  const aiRec = computeDriverRecommendation(driver, { radiusKm: 10 });
  const aiReason = aiRec.isAiRecommended ? t(aiRec.reasonKey as any, aiRec.reasonParams) : '';
  const locality = driver.baseLocation?.area || driver.serviceArea || '';
  const vehicleClasses = driver.dlVehicleClasses || [];
  const reviewTotal = driver.reviewCount || 0;
  // Per-day rates only: the full itemized estimate for the trip lives on BookingReview.
  const tierLabels: Record<RateTierKey, string> = {
    local: t('localDayRate', { hours: rateCard.standardDutyHours }),
    multiDay: t('multiDayDailyRateLabel'),
    outstation: t('outstationDayRate'),
  };
  const rateRows: { key: string; label: string; value: string; highlight?: boolean; note?: string }[] = [
    ...buildDailyRateTiers(driver, rateCard, searchParams).map(({ tier, amount, appliesToTrip }) => ({
      key: tier,
      label: tierLabels[tier],
      value: `${formatCurrency(amount)}${t('perDay')}`,
      highlight: appliesToTrip,
      note: appliesToTrip ? t('rateAppliesToTrip') : undefined,
    })),
    {
      key: 'food',
      label: t('mandatoryFoodAllowanceTitle'),
      value: `${formatCurrency(rateCard.foodAllowancePerDay)}${t('perDay')}`,
    },
    {
      key: 'extraHour',
      label: t('extraHourRate'),
      value: `${formatCurrency(rateCard.extraHourRate)}${t('perHr')}`,
      note: t('extraHourMutuallyAgreed'),
    },
  ];

  const showBeFirst = driver.reviewCount === 0 && reviews.length === 0;
  const visibleReviews = showAllReviews ? reviews : reviews.slice(0, REVIEWS_SHOWN_FIRST);
  const isGemini = reviewSummary?.source === 'gemini';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* HERO */}
        <GradientSurface preset="hero" style={[styles.heroCard, makeShadow(2, colors.shadow)]}>
          <View style={styles.heartCorner}>
            <PreferredDriverHeart
              compact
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
                } catch {
                  appAlert(t('error'), t('prefDriverSaveFailed'), undefined, { variant: 'warning' });
                } finally {
                  setPrefBusy(false);
                }
              }}
            />
          </View>
          <View style={styles.avatarWrap}>
            <View
              style={[
                styles.avatarRing,
                { borderColor: isVerified ? colors.success : colors.gradientChipBorder },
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
                <ShieldCheck size={14} color={colors.textOnSuccess} />
              </View>
            )}
          </View>

          <Text style={[styles.heroName, { color: colors.textOnHero }]} numberOfLines={2}>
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
            {driver.outstationCleared ? <OutstationClearedBadge /> : null}
            {aiRec.isAiRecommended && <AiRecommendedPill />}
            <TrustPassportChip driverId={driver.id} driverName={driver.name} />
          </View>
          {aiReason ? (
            <Text style={[styles.aiReason, { color: colors.textOnHeroMuted }]}>
              {aiReason}
            </Text>
          ) : null}

          {locality ? (
            <View style={styles.localityRow}>
              <MapPin size={14} color={colors.textOnHeroMuted} />
              <Text style={[styles.localityText, { color: colors.textOnHeroMuted }]} numberOfLines={1}>
                {locality}
              </Text>
            </View>
          ) : null}
        </GradientSurface>

        {/* KPI TILES */}
        <View style={styles.kpiRow}>
          <AppCard variant="outlined" padding="md" style={styles.kpiTile}>
            <IconBadge icon={Route} tone="primary" size="sm" />
            <Text style={[styles.kpiValue, theme.tabularNums, { color: colors.textPrimary }]}>
              {driver.completedTrips ?? 0}
            </Text>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
              {t('completedTrips')}
            </Text>
          </AppCard>
          <AppCard variant="outlined" padding="md" style={styles.kpiTile}>
            <IconBadge icon={Star} tone="warning" size="sm" />
            <View style={styles.kpiValueRow}>
              <Star size={14} color={colors.starActive} fill={colors.starActive} />
              <Text style={[styles.kpiValue, theme.tabularNums, { color: colors.textPrimary }]}>
                {getRatingLabel(driver, t('ratingNewLabel'))}
              </Text>
            </View>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
              {(driver.reviewCount || 0) > 0 ? t('drv4_avgRating') : t('noReviewsYet')}
            </Text>
            <Text style={[styles.kpiMeta, theme.tabularNums, { color: colors.textSecondary }]}>
              {t('reviewsCountBadge', { count: reviewTotal })}
            </Text>
          </AppCard>
          <AppCard variant="outlined" padding="md" style={styles.kpiTile}>
            <IconBadge icon={Briefcase} tone="info" size="sm" />
            <Text style={[styles.kpiValue, theme.tabularNums, { color: colors.textPrimary }]}>
              {t('yearsShortVal', { years: driver.experienceYears })}
            </Text>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
              {t('yearsOfExp')}
            </Text>
          </AppCard>
        </View>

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

        {/* ABOUT AND SKILLS */}
        <SectionHeader title={t('dpAboutSkills')} style={styles.sectionHeader} />
        <AppCard variant="outlined" padding="md" style={styles.section}>
          <Text style={[styles.bioText, { color: colors.textPrimary }]}>{driver.about || t('defaultDriverBio')}</Text>
          <View style={styles.skillsWrap}>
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
          <View style={styles.dlRow}>
            <FileCheck2 size={16} color={isVerified ? colors.success : colors.textSecondary} />
            <Text style={[styles.dlText, { color: colors.textSecondary }]}>
              {isVerified ? t('drv4_dlVerified') : t('drv4_dlPending')}
            </Text>
          </View>
        </AppCard>

        {/* REFERENCES (or a welcome card for a verified driver nobody has reviewed yet) */}
        {references.length > 0 ? (
          <SectionHeader
            title={t('previousCustomerReferences')}
            subtitle={t('maxTwoRefs')}
            style={styles.sectionHeader}
          />
        ) : null}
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
                    <Text style={[styles.cardMeta, { color: colors.textSecondary }]}>
                      {t('tripCompletedMonthLabel', {
                        month:
                          ref.tripDateMonth && ref.tripDateMonth !== 'Invalid Date'
                            ? ref.tripDateMonth
                            : t('verifiedTrip'),
                      })}
                    </Text>
                  </View>
                  <StarRow rating={ref.rating} />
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
        ) : isUnreviewedVerifiedDriver ? (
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
        ) : null}

        {/* REVIEWS (the welcome card above already covers a driver nobody has reviewed yet) */}
        {isUnreviewedVerifiedDriver ? null : (
          <>
            <SectionHeader title={`${t('customerReviews')} (${reviews.length})`} style={styles.sectionHeader} />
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
            {reviews.length > 0 ? (
              visibleReviews.map((r) => <DriverReviewCard key={r.id} review={r} />)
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
            {reviews.length > visibleReviews.length ? (
              <PrimaryButton
                title={t('dpShowAllReviews', { count: reviews.length })}
                variant="outline"
                size="sm"
                fullWidth
                onPress={() => setShowAllReviews(true)}
                testID="driver-show-all-reviews"
              />
            ) : null}
          </>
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
        <PrimaryButton
          title={t('bookThisDriver')}
          onPress={() =>
            // Opened from "My Drivers" there is no trip yet, so collect its details first.
            searchParams
              ? navigation.navigate('BookingReview', { driver, searchParams })
              : navigation.navigate('TripRequirements', { preselectedDriver: driver })
          }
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

  heartCorner: { position: 'absolute', top: theme.spacing.sm, right: theme.spacing.sm, zIndex: 1 },
  skillsWrap: { marginTop: theme.spacing.sm },
  dlRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginTop: theme.spacing.md },
  dlText: { ...theme.typography.small, flex: 1 },
  heroCard: { alignItems: 'center', padding: theme.spacing.md + 4, marginBottom: theme.spacing.md },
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


  listCard: { marginBottom: theme.spacing.sm },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  cardHeaderText: { flex: 1 },
  cardName: { ...theme.typography.subheading },
  cardMeta: { ...theme.typography.small, marginTop: theme.spacing.xxs },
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
  ctaButton: { flex: 1 },
});
