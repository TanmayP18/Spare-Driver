import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IndianRupee, Clock, Wallet, Route, ShieldCheck, Info } from 'lucide-react-native';
import { theme } from '../../theme';
import { AppCard } from '../../components/AppCard';
import { CollapsibleCard } from '../../components/CollapsibleCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { IconBadgeTone } from '../../components/IconBadge';
import { RateCardService, DEFAULT_STANDARD_RATE_CARD } from '../../services/rateCardService';
import { CONFIRMATION_DEPOSIT, DRIVER_DEPOSIT_ADVANCE, PLATFORM_FEE, formatCurrency } from '../../utils/pricingUtils';
import { FOOD_ALLOWANCE_PER_DAY, MAX_DAILY_RATE_CAP, MIN_ADMIN_FLOOR_RATE, validateAdminMinRates } from '../../utils/rateCardUtils';
import { StandardRateCard } from '../../types';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { ScreenHero } from '../../components/ScreenHero';
import { LoadFailedState } from '../../components/EmptyState';
import { createSubmitLock } from '../../utils/submitGuard';
import { formatIstDateTime } from '../../utils/istFormat';

export const AdminRateCard = ({ navigation }: any) => {
  const [rateCard, setRateCard] = useState<StandardRateCard>(DEFAULT_STANDARD_RATE_CARD);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const saveLock = useRef(createSubmitLock()).current;

  // Form state
  const [dailyRateLocal, setDailyRateLocal] = useState(String(DEFAULT_STANDARD_RATE_CARD.dailyRateLocal));
  const [dailyRateOutstation, setDailyRateOutstation] = useState(String(DEFAULT_STANDARD_RATE_CARD.dailyRateOutstation));
  const [standardDutyHours, setStandardDutyHours] = useState(String(DEFAULT_STANDARD_RATE_CARD.standardDutyHours));
  const [extraHourRate, setExtraHourRate] = useState(String(DEFAULT_STANDARD_RATE_CARD.extraHourRate));
  const [multiDayDiscountDailyRate, setMultiDayDiscountDailyRate] = useState(String(DEFAULT_STANDARD_RATE_CARD.multiDayDiscountDailyRate));
  const [foodAllowancePerDay, setFoodAllowancePerDay] = useState(String(DEFAULT_STANDARD_RATE_CARD.foodAllowancePerDay));
  const [advanceDepositPercent, setAdvanceDepositPercent] = useState(String(DEFAULT_STANDARD_RATE_CARD.advanceDepositPercent));
  const [cancellationPolicyHours, setCancellationPolicyHours] = useState(String(DEFAULT_STANDARD_RATE_CARD.cancellationPolicyHours));
  const [outstationOneWayReturnAllowance, setOutstationOneWayReturnAllowance] = useState(String(DEFAULT_STANDARD_RATE_CARD.outstationOneWayReturnAllowance));
  const [suvMultiplier, setSuvMultiplier] = useState(String(DEFAULT_STANDARD_RATE_CARD.suvMultiplier));
  const [luxuryMultiplier, setLuxuryMultiplier] = useState(String(DEFAULT_STANDARD_RATE_CARD.luxuryMultiplier));
  const [freeCancellationHours, setFreeCancellationHours] = useState(String(DEFAULT_STANDARD_RATE_CARD.freeCancellationHours));
  const [sameDayGraceMinutes, setSameDayGraceMinutes] = useState(String(DEFAULT_STANDARD_RATE_CARD.sameDayGraceMinutes));
  const [paymentWindowMinutes, setPaymentWindowMinutes] = useState(String(DEFAULT_STANDARD_RATE_CARD.paymentWindowMinutes));
  const [termsAndConditions, setTermsAndConditions] = useState('');

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const populateForm = useCallback((card: StandardRateCard) => {
    setDailyRateLocal(String(card.dailyRateLocal ?? DEFAULT_STANDARD_RATE_CARD.dailyRateLocal));
    setDailyRateOutstation(String(card.dailyRateOutstation ?? DEFAULT_STANDARD_RATE_CARD.dailyRateOutstation));
    setStandardDutyHours(String(card.standardDutyHours ?? DEFAULT_STANDARD_RATE_CARD.standardDutyHours));
    setExtraHourRate(String(card.extraHourRate ?? DEFAULT_STANDARD_RATE_CARD.extraHourRate));
    setMultiDayDiscountDailyRate(String(card.multiDayDiscountDailyRate ?? DEFAULT_STANDARD_RATE_CARD.multiDayDiscountDailyRate));
    setFoodAllowancePerDay(String(card.foodAllowancePerDay ?? DEFAULT_STANDARD_RATE_CARD.foodAllowancePerDay));
    setAdvanceDepositPercent(String(card.advanceDepositPercent ?? DEFAULT_STANDARD_RATE_CARD.advanceDepositPercent));
    setCancellationPolicyHours(String(card.cancellationPolicyHours ?? DEFAULT_STANDARD_RATE_CARD.cancellationPolicyHours));
    setOutstationOneWayReturnAllowance(String(card.outstationOneWayReturnAllowance ?? DEFAULT_STANDARD_RATE_CARD.outstationOneWayReturnAllowance));
    setSuvMultiplier(String(card.suvMultiplier ?? DEFAULT_STANDARD_RATE_CARD.suvMultiplier));
    setLuxuryMultiplier(String(card.luxuryMultiplier ?? DEFAULT_STANDARD_RATE_CARD.luxuryMultiplier));
    setFreeCancellationHours(String(card.freeCancellationHours ?? DEFAULT_STANDARD_RATE_CARD.freeCancellationHours));
    setSameDayGraceMinutes(String(card.sameDayGraceMinutes ?? DEFAULT_STANDARD_RATE_CARD.sameDayGraceMinutes));
    setPaymentWindowMinutes(String(card.paymentWindowMinutes ?? DEFAULT_STANDARD_RATE_CARD.paymentWindowMinutes));
    setTermsAndConditions(card.termsAndConditions || '');
  }, []);

  const loadRateCard = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      // The published card or nothing: saving over cached or default rates would change live prices by accident.
      const card = await RateCardService.getRateCardForBooking();
      setRateCard(card);
      populateForm(card);
    } catch (e) {
      console.warn('Error loading rate card in admin:', e);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [populateForm]);

  useEffect(() => {
    loadRateCard();
  }, [loadRateCard]);

  const handleSave = async () => {
    const local = parseFloat(dailyRateLocal);
    const outstation = parseFloat(dailyRateOutstation);
    const dutyHours = parseFloat(standardDutyHours);
    const extra = parseFloat(extraHourRate);
    const multiDay = parseFloat(multiDayDiscountDailyRate);
    const food = parseFloat(foodAllowancePerDay);
    const deposit = parseFloat(advanceDepositPercent);
    const cancelWindow = parseFloat(cancellationPolicyHours);
    const oneWayReturn = parseFloat(outstationOneWayReturnAllowance);
    const suvMultVal = parseFloat(suvMultiplier);
    const luxuryMultVal = parseFloat(luxuryMultiplier);
    const freeCancelHrsVal = parseFloat(freeCancellationHours);
    const graceMinsVal = parseFloat(sameDayGraceMinutes);
    const payWinMinsVal = parseFloat(paymentWindowMinutes);

    // Strict validation for Admin minimum rate floors (>= ₹300 and <= ₹5,000, integers)
    const floorCheck = validateAdminMinRates({
      local: dailyRateLocal,
      multiDay: multiDayDiscountDailyRate,
      outstation: dailyRateOutstation,
    });
    if (!floorCheck.ok || !floorCheck.values) {
      appAlert(
        t('error'),
        t('errAdminMinFloorRange', { min: MIN_ADMIN_FLOOR_RATE, max: MAX_DAILY_RATE_CAP }),
        undefined,
        { variant: 'warning' }
      );
      return;
    }
    if (isNaN(dutyHours) || dutyHours < 1 || dutyHours > 24) {
      appAlert(t('error'), t('errDutyHoursRange'), undefined, { variant: 'warning' });
      return;
    }
    if (isNaN(extra) || extra < 0) {
      appAlert(t('error'), t('errExtraHourNegative'), undefined, { variant: 'warning' });
      return;
    }
    if (isNaN(food) || food < FOOD_ALLOWANCE_PER_DAY) {
      appAlert(t('error'), t('errFoodAllowanceMin', { min: formatCurrency(FOOD_ALLOWANCE_PER_DAY) }), undefined, { variant: 'warning' });
      return;
    }
    if (isNaN(deposit) || deposit < 0 || deposit > 100) {
      appAlert(t('error'), t('errAdvancePercentRange'), undefined, { variant: 'warning' });
      return;
    }
    if (isNaN(cancelWindow) || cancelWindow < 0) {
      appAlert(t('error'), t('errCancelWindowNegative'), undefined, { variant: 'warning' });
      return;
    }
    if (isNaN(oneWayReturn) || oneWayReturn < 0) {
      appAlert(t('error'), t('errNonNegativeNumber'), undefined, { variant: 'warning' });
      return;
    }
    if (isNaN(suvMultVal) || suvMultVal < 1 || isNaN(luxuryMultVal) || luxuryMultVal < 1) {
      appAlert(t('error'), t('errMultiplierMinOne'), undefined, { variant: 'warning' });
      return;
    }
    if (isNaN(freeCancelHrsVal) || freeCancelHrsVal < 1) {
      appAlert(t('error'), t('errFreeCancelHoursMin1'), undefined, { variant: 'warning' });
      return;
    }
    if (isNaN(graceMinsVal) || graceMinsVal < 0 || isNaN(payWinMinsVal) || payWinMinsVal < 5) {
      appAlert(t('error'), t('errNonNegativeNumber'), undefined, { variant: 'warning' });
      return;
    }

    if (!saveLock.acquire()) return;
    setSaving(true);
    const adminUid = getAuth().currentUser?.uid || 'admin_manual';

    try {
      const updated = await RateCardService.updateRateCard(
        {
          dailyRateLocal: Math.round(local),
          dailyRateOutstation: Math.round(outstation),
          standardDutyHours: Math.round(dutyHours),
          extraHourRate: Math.round(extra),
          multiDayDiscountDailyRate: isNaN(multiDay) ? undefined : Math.round(multiDay),
          nightAllowance: 0, // night allowance discontinued; field kept for schema compatibility
          foodAllowancePerDay: Math.round(food),
          advanceDepositPercent: Math.round(deposit),
          cancellationPolicyHours: Math.round(cancelWindow),
          outstationOneWayReturnAllowance: Math.round(oneWayReturn),
          outstationIncludedKmPerDay: 0,
          outstationExtraKmRate: 0,
          suvMultiplier: Math.round(suvMultVal * 100) / 100,
          luxuryMultiplier: Math.round(luxuryMultVal * 100) / 100,
          confirmationDepositAmount: CONFIRMATION_DEPOSIT,
          platformBookingFee: PLATFORM_FEE,
          freeCancellationHours: Math.round(freeCancelHrsVal),
          sameDayGraceMinutes: Math.round(graceMinsVal),
          paymentWindowMinutes: Math.round(payWinMinsVal),
          termsAndConditions: termsAndConditions.trim(),
        },
        adminUid
      );

      setRateCard(updated);
      populateForm(updated);
      appAlert(
        t('success'),
        t('rateScheduleUpdatedMsg', { version: updated.version }),
        [{ text: t('ok'), onPress: () => navigation.goBack() }], { variant: 'success' }
      );
    } catch (e) {
      console.warn('Rate card not saved:', e);
      appAlert(t('error'), t('failedUpdateRateCard'), undefined, { variant: 'danger' });
    } finally {
      saveLock.release();
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  if (failed) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <LoadFailedState onRetry={loadRateCard} />
      </View>
    );
  }

  const renderField = (
    label: string,
    value: string,
    onChange: (v: string) => void,
    placeholder: string,
    multiline = false,
    hint?: string,
  ) => (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.inputPlaceholder}
        keyboardType={multiline ? 'default' : 'numeric'}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[
          styles.input,
          multiline ? styles.inputMultiline : theme.tabularNums,
          { backgroundColor: colors.inputBackground, color: colors.textPrimary },
        ]}
      />
      {hint ? <Text style={[styles.sectionHelper, { color: colors.textSecondary }]}>{hint}</Text> : null}
    </View>
  );

  const renderSection = (
    title: string,
    icon: any,
    tone: IconBadgeTone,
    children: React.ReactNode,
    defaultOpen = false,
  ) => (
    <CollapsibleCard title={title} icon={icon} tone={tone} defaultOpen={defaultOpen}>
      <View style={styles.sectionBody}>{children}</View>
    </CollapsibleCard>
  );

  const footerPad = Math.max(insets.bottom, theme.spacing.md);

  return (
    <KeyboardAvoidingContainer
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 96 + footerPad }]}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHero icon={IndianRupee} title={t('s2RateHeroTitle')} subtitle={t('s2RateHeroSub')} style={styles.hero} testID="admin-rate-hero" />

        {/* VERSION INFO BANNER */}
        <AppCard variant="tinted" style={styles.bannerCard}>
          <View style={styles.bannerHeader}>
            <Text style={[styles.bannerTitle, theme.tabularNums, { color: colors.textPrimary }]}>
              {t('platformStandardRateCardVersion', { version: rateCard.version })}
            </Text>
            <View style={[styles.activePill, { backgroundColor: colors.successSoft }]}>
              <Text style={[styles.activePillText, { color: colors.successSoftText }]}>{t('activeBadge')}</Text>
            </View>
          </View>
          <Text style={[styles.bannerSub, theme.tabularNums, { color: colors.textSecondary }]}>
            {t('lastUpdatedLabel', { date: formatIstDateTime(rateCard.updatedAt) })}
          </Text>
          <View style={styles.noticeRow}>
            <Info size={16} color={colors.textSecondary} />
            <Text style={[styles.noticeText, { color: colors.textSecondary }]}>{t('adminRateBannerNotice', { max: formatCurrency(MAX_DAILY_RATE_CAP) })}</Text>
          </View>
        </AppCard>

        {renderSection(t('adminMinRateFloorsTitle'), IndianRupee, 'primary', (
          <>
            <Text style={[styles.sectionHelper, { color: colors.textSecondary }]}>
              {t('adminMinRateFloorsSub', { min: MIN_ADMIN_FLOOR_RATE, max: MAX_DAILY_RATE_CAP })}
            </Text>
            {renderField(t('adminLocalMinField'), dailyRateLocal, setDailyRateLocal, String(DEFAULT_STANDARD_RATE_CARD.dailyRateLocal), false, t('s2TierLocal'))}
            {renderField(t('adminMultiDayMinField'), multiDayDiscountDailyRate, setMultiDayDiscountDailyRate, String(DEFAULT_STANDARD_RATE_CARD.multiDayDiscountDailyRate), false, t('s2TierMultiDay'))}
            {renderField(t('adminOutstationMinField'), dailyRateOutstation, setDailyRateOutstation, String(DEFAULT_STANDARD_RATE_CARD.dailyRateOutstation), false, t('s2TierOutstation'))}
          </>
        ), true)}

        {renderSection(t('adminRateSec2'), Clock, 'info', (
          <>
            {renderField(t('standardDutyHoursField'), standardDutyHours, setStandardDutyHours, String(DEFAULT_STANDARD_RATE_CARD.standardDutyHours))}
            {renderField(t('extraHourRateField'), extraHourRate, setExtraHourRate, String(DEFAULT_STANDARD_RATE_CARD.extraHourRate))}
          </>
        ))}

        {renderSection(t('adminRateSec3'), ShieldCheck, 'success', (
          <>
            {renderField(t('mandatoryFoodField'), foodAllowancePerDay, setFoodAllowancePerDay, String(DEFAULT_STANDARD_RATE_CARD.foodAllowancePerDay))}
            {renderField(t('advanceDepositPctField'), advanceDepositPercent, setAdvanceDepositPercent, String(DEFAULT_STANDARD_RATE_CARD.advanceDepositPercent))}
            {renderField(t('freeCancelWindowField'), cancellationPolicyHours, setCancellationPolicyHours, String(DEFAULT_STANDARD_RATE_CARD.cancellationPolicyHours))}
            {renderField(t('platformTermsField'), termsAndConditions, setTermsAndConditions, t('platformTermsPlaceholder'), true)}
          </>
        ))}

        {renderSection(t('adminRateSec4'), Route, 'warning', (
          <>
            {renderField(t('outstationOneWayReturnField'), outstationOneWayReturnAllowance, setOutstationOneWayReturnAllowance, String(DEFAULT_STANDARD_RATE_CARD.outstationOneWayReturnAllowance))}
            {renderField(t('suvMultiplierField'), suvMultiplier, setSuvMultiplier, String(DEFAULT_STANDARD_RATE_CARD.suvMultiplier))}
            {renderField(t('luxuryMultiplierField'), luxuryMultiplier, setLuxuryMultiplier, String(DEFAULT_STANDARD_RATE_CARD.luxuryMultiplier))}
          </>
        ))}

        {renderSection(t('adminRateSec5'), Wallet, 'primary', (
          <>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              {t('adminDepositFixedNote', {
                total: formatCurrency(CONFIRMATION_DEPOSIT),
                advance: formatCurrency(DRIVER_DEPOSIT_ADVANCE),
                fee: formatCurrency(PLATFORM_FEE),
              })}
            </Text>
            {renderField(t('freeCancellationHoursField'), freeCancellationHours, setFreeCancellationHours, String(DEFAULT_STANDARD_RATE_CARD.freeCancellationHours))}
            {renderField(t('sameDayGraceMinutesField'), sameDayGraceMinutes, setSameDayGraceMinutes, String(DEFAULT_STANDARD_RATE_CARD.sameDayGraceMinutes))}
            {renderField(t('paymentWindowMinutesField'), paymentWindowMinutes, setPaymentWindowMinutes, String(DEFAULT_STANDARD_RATE_CARD.paymentWindowMinutes))}
          </>
        ))}
      </KeyboardAwareScrollView>

      <View
        style={[
          styles.footer,
          { backgroundColor: colors.surface, borderTopColor: colors.borderSubtle, paddingBottom: footerPad },
        ]}
      >
        <PrimaryButton
          title={saving ? t('saving') : t('publishEnforceRatesBtn')}
          onPress={handleSave}
          testID="admin-rate-save"
          loading={saving}
          disabled={saving}
          fullWidth
        />
      </View>
    </KeyboardAvoidingContainer>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: theme.spacing.sm, fontSize: 14 },
  content: { padding: theme.spacing.md, gap: theme.spacing.md },
  hero: { marginBottom: 0 },
  bannerCard: { gap: theme.spacing.xs },
  bannerHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  bannerTitle: { flex: 1, fontSize: 16, fontWeight: '700' },
  activePill: {
    flexShrink: 0,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  activePillText: { fontSize: 12, fontWeight: '700' },
  bannerSub: { fontSize: 13 },
  noticeRow: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.xs },
  noticeText: { flex: 1, fontSize: 13, lineHeight: 18 },
  sectionBody: { gap: theme.spacing.sm },
  sectionHelper: { ...theme.typography.small, marginBottom: theme.spacing.xs },
  field: { gap: theme.spacing.xs },
  fieldLabel: { fontSize: 13, fontWeight: '600' },
  input: {
    minHeight: theme.minTouch,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontSize: 16,
  },
  inputMultiline: { minHeight: 120 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
