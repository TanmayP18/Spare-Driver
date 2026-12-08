import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { FormInput } from '../../components/FormInput';
import { RateCardService, DEFAULT_STANDARD_RATE_CARD } from '../../services/rateCardService';
import { StandardRateCard } from '../../types';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatCurrency } from '../../utils/pricingUtils';

export const AdminRateCard = ({ navigation }: any) => {
  const [rateCard, setRateCard] = useState<StandardRateCard>(DEFAULT_STANDARD_RATE_CARD);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form state
  const [dailyRateLocal, setDailyRateLocal] = useState('800');
  const [dailyRateOutstation, setDailyRateOutstation] = useState('1000');
  const [standardDutyHours, setStandardDutyHours] = useState('8');
  const [extraHourRate, setExtraHourRate] = useState('100');
  const [multiDayDiscountDailyRate, setMultiDayDiscountDailyRate] = useState('900');
  const [nightAllowance, setNightAllowance] = useState('300');
  const [foodAllowancePerDay, setFoodAllowancePerDay] = useState('500');
  const [advanceDepositPercent, setAdvanceDepositPercent] = useState('20');
  const [cancellationPolicyHours, setCancellationPolicyHours] = useState('24');
  const [outstationOneWayReturnAllowance, setOutstationOneWayReturnAllowance] = useState('500');
  const [outstationIncludedKmPerDay, setOutstationIncludedKmPerDay] = useState('250');
  const [outstationExtraKmRate, setOutstationExtraKmRate] = useState('3');
  const [suvMultiplier, setSuvMultiplier] = useState('1.15');
  const [luxuryMultiplier, setLuxuryMultiplier] = useState('1.3');
  const [confirmationDepositAmount, setConfirmationDepositAmount] = useState('200');
  const [platformBookingFee, setPlatformBookingFee] = useState('10');
  const [freeCancellationHours, setFreeCancellationHours] = useState('8');
  const [sameDayGraceMinutes, setSameDayGraceMinutes] = useState('15');
  const [paymentWindowMinutes, setPaymentWindowMinutes] = useState('30');
  const [termsAndConditions, setTermsAndConditions] = useState('');

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  useEffect(() => {
    loadRateCard();
  }, []);

  const loadRateCard = async () => {
    setLoading(true);
    try {
      const card = await RateCardService.getRateCard();
      setRateCard(card);
      populateForm(card);
    } catch (e) {
      console.warn('Error loading rate card in admin:', e);
      populateForm(DEFAULT_STANDARD_RATE_CARD);
    } finally {
      setLoading(false);
    }
  };

  const populateForm = (card: StandardRateCard) => {
    setDailyRateLocal(String(card.dailyRateLocal ?? 800));
    setDailyRateOutstation(String(card.dailyRateOutstation ?? 1000));
    setStandardDutyHours(String(card.standardDutyHours ?? 8));
    setExtraHourRate(String(card.extraHourRate ?? 100));
    setMultiDayDiscountDailyRate(String(card.multiDayDiscountDailyRate ?? 900));
    setNightAllowance(String(card.nightAllowance ?? 300));
    setFoodAllowancePerDay(String(card.foodAllowancePerDay ?? 500));
    setAdvanceDepositPercent(String(card.advanceDepositPercent ?? 20));
    setCancellationPolicyHours(String(card.cancellationPolicyHours ?? 24));
    setOutstationOneWayReturnAllowance(String(card.outstationOneWayReturnAllowance ?? 500));
    setOutstationIncludedKmPerDay(String(card.outstationIncludedKmPerDay ?? 250));
    setOutstationExtraKmRate(String(card.outstationExtraKmRate ?? 3));
    setSuvMultiplier(String(card.suvMultiplier ?? 1.15));
    setLuxuryMultiplier(String(card.luxuryMultiplier ?? 1.3));
    setConfirmationDepositAmount(String(card.confirmationDepositAmount ?? 200));
    setPlatformBookingFee(String(card.platformBookingFee ?? 10));
    setFreeCancellationHours(String(card.freeCancellationHours ?? 8));
    setSameDayGraceMinutes(String(card.sameDayGraceMinutes ?? 15));
    setPaymentWindowMinutes(String(card.paymentWindowMinutes ?? 30));
    setTermsAndConditions(card.termsAndConditions || '');
  };

  const handleSave = async () => {
    const local = parseFloat(dailyRateLocal);
    const outstation = parseFloat(dailyRateOutstation);
    const dutyHours = parseFloat(standardDutyHours);
    const extra = parseFloat(extraHourRate);
    const multiDay = parseFloat(multiDayDiscountDailyRate);
    const night = parseFloat(nightAllowance);
    const food = parseFloat(foodAllowancePerDay);
    const deposit = parseFloat(advanceDepositPercent);
    const cancelWindow = parseFloat(cancellationPolicyHours);
    const oneWayReturn = parseFloat(outstationOneWayReturnAllowance);
    const includedKm = parseFloat(outstationIncludedKmPerDay);
    const extraKmRateVal = parseFloat(outstationExtraKmRate);
    const suvMultVal = parseFloat(suvMultiplier);
    const luxuryMultVal = parseFloat(luxuryMultiplier);
    const depositAmtVal = parseFloat(confirmationDepositAmount);
    const platformFeeVal = parseFloat(platformBookingFee);
    const freeCancelHrsVal = parseFloat(freeCancellationHours);
    const graceMinsVal = parseFloat(sameDayGraceMinutes);
    const payWinMinsVal = parseFloat(paymentWindowMinutes);

    // Strict validation
    if (isNaN(local) || local <= 0) {
      Alert.alert(t('error'), t('errLocalRatePositive'));
      return;
    }
    if (isNaN(outstation) || outstation <= 0) {
      Alert.alert(t('error'), t('errOutstationRatePositive'));
      return;
    }
    if (isNaN(dutyHours) || dutyHours < 1 || dutyHours > 24) {
      Alert.alert(t('error'), t('errDutyHoursRange'));
      return;
    }
    if (isNaN(extra) || extra < 0) {
      Alert.alert(t('error'), t('errExtraHourNegative'));
      return;
    }
    if (isNaN(night) || night < 0) {
      Alert.alert(t('error'), t('errNightAllowanceNegative'));
      return;
    }
    if (isNaN(food) || food < 500) {
      Alert.alert(t('error'), t('errFoodAllowanceMin500'));
      return;
    }
    if (isNaN(deposit) || deposit < 0 || deposit > 100) {
      Alert.alert(t('error'), t('errAdvancePercentRange'));
      return;
    }
    if (isNaN(cancelWindow) || cancelWindow < 0) {
      Alert.alert(t('error'), t('errCancelWindowNegative'));
      return;
    }
    if (isNaN(oneWayReturn) || oneWayReturn < 0 || isNaN(includedKm) || includedKm < 0 || isNaN(extraKmRateVal) || extraKmRateVal < 0) {
      Alert.alert(t('error'), t('errNonNegativeNumber'));
      return;
    }
    if (isNaN(suvMultVal) || suvMultVal < 1 || isNaN(luxuryMultVal) || luxuryMultVal < 1) {
      Alert.alert(t('error'), t('errMultiplierMinOne'));
      return;
    }
    if (isNaN(depositAmtVal) || depositAmtVal < 50) {
      Alert.alert(t('error'), t('errDepositMin50'));
      return;
    }
    if (isNaN(platformFeeVal) || platformFeeVal < 0 || platformFeeVal >= depositAmtVal) {
      Alert.alert(t('error'), t('errPlatformFeeRange'));
      return;
    }
    if (isNaN(freeCancelHrsVal) || freeCancelHrsVal < 1) {
      Alert.alert(t('error'), t('errFreeCancelHoursMin1'));
      return;
    }
    if (isNaN(graceMinsVal) || graceMinsVal < 0 || isNaN(payWinMinsVal) || payWinMinsVal < 5) {
      Alert.alert(t('error'), t('errNonNegativeNumber'));
      return;
    }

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
          nightAllowance: Math.round(night),
          foodAllowancePerDay: Math.round(food),
          advanceDepositPercent: Math.round(deposit),
          cancellationPolicyHours: Math.round(cancelWindow),
          outstationOneWayReturnAllowance: Math.round(oneWayReturn),
          outstationIncludedKmPerDay: Math.round(includedKm),
          outstationExtraKmRate: Math.round(extraKmRateVal * 100) / 100,
          suvMultiplier: Math.round(suvMultVal * 100) / 100,
          luxuryMultiplier: Math.round(luxuryMultVal * 100) / 100,
          confirmationDepositAmount: Math.round(depositAmtVal),
          platformBookingFee: Math.round(platformFeeVal),
          freeCancellationHours: Math.round(freeCancelHrsVal),
          sameDayGraceMinutes: Math.round(graceMinsVal),
          paymentWindowMinutes: Math.round(payWinMinsVal),
          termsAndConditions: termsAndConditions.trim(),
        },
        adminUid
      );

      setRateCard(updated);
      populateForm(updated);
      Alert.alert(
        t('success'),
        t('rateScheduleUpdatedMsg', { version: updated.version }),
        [{ text: t('ok'), onPress: () => navigation.goBack() }]
      );
    } catch (e: any) {
      Alert.alert(t('error'), e.message || t('failedUpdateRateCard'));
    } finally {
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

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      {/* VERSION INFO BANNER */}
      <BaseCard style={[styles.bannerCard, { backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF', borderColor: colors.primary }]}>
        <View style={styles.bannerHeader}>
          <Text style={[styles.bannerTitle, { color: colors.primary }]}>
            {t('platformStandardRateCardVersion', { version: rateCard.version })}
          </Text>
          <View style={styles.activePill}>
            <Text style={styles.activePillText}>{t('activeBadge')}</Text>
          </View>
        </View>
        <Text style={[styles.bannerSub, { color: colors.textSecondary }]}>
          {t('lastUpdatedLabel', { date: new Date(rateCard.updatedAt).toLocaleString() })}
        </Text>
        <Text style={[styles.bannerNotice, { color: colors.textSecondary }]}>
          {t('adminRateBannerNotice')}
        </Text>
      </BaseCard>

      {/* CORE DAILY RATES */}
      <BaseCard style={styles.sectionCard}>
        <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>{t('adminRateSec1')}</Text>

        <FormInput
          label={t('localDailyRateField')}
          value={dailyRateLocal}
          onChangeText={setDailyRateLocal}
          keyboardType="numeric"
          placeholder="800"
        />

        <FormInput
          label={t('outstationDailyRateField')}
          value={dailyRateOutstation}
          onChangeText={setDailyRateOutstation}
          keyboardType="numeric"
          placeholder="1000"
        />

        <FormInput
          label={t('multiDayDailyRateField')}
          value={multiDayDiscountDailyRate}
          onChangeText={setMultiDayDiscountDailyRate}
          keyboardType="numeric"
          placeholder="900"
        />
      </BaseCard>

      {/* DUTY HOURS & OVERTIME */}
      <BaseCard style={styles.sectionCard}>
        <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>{t('adminRateSec2')}</Text>

        <FormInput
          label={t('standardDutyHoursField')}
          value={standardDutyHours}
          onChangeText={setStandardDutyHours}
          keyboardType="numeric"
          placeholder="8"
        />

        <FormInput
          label={t('extraHourRateField')}
          value={extraHourRate}
          onChangeText={setExtraHourRate}
          keyboardType="numeric"
          placeholder="100"
        />
      </BaseCard>

      {/* ALLOWANCES & DEPOSITS */}
      <BaseCard style={styles.sectionCard}>
        <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>{t('adminRateSec3')}</Text>

        <FormInput
          label={t('mandatoryFoodField')}
          value={foodAllowancePerDay}
          onChangeText={setFoodAllowancePerDay}
          keyboardType="numeric"
          placeholder="500"
        />

        <FormInput
          label={t('nightDrivingAllowanceField')}
          value={nightAllowance}
          onChangeText={setNightAllowance}
          keyboardType="numeric"
          placeholder="300"
        />

        <FormInput
          label={t('advanceDepositPctField')}
          value={advanceDepositPercent}
          onChangeText={setAdvanceDepositPercent}
          keyboardType="numeric"
          placeholder="20"
        />

        <FormInput
          label={t('freeCancelWindowField')}
          value={cancellationPolicyHours}
          onChangeText={setCancellationPolicyHours}
          keyboardType="numeric"
          placeholder="24"
        />

        <FormInput
          label={t('platformTermsField')}
          value={termsAndConditions}
          onChangeText={setTermsAndConditions}
          placeholder={t('platformTermsPlaceholder')}
          multiline
        />
      </BaseCard>

      {/* HYBRID MULTIPLIERS & SURCHARGES */}
      <BaseCard style={styles.sectionCard}>
        <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>{t('adminRateSec4')}</Text>

        <FormInput
          label={t('outstationOneWayReturnField')}
          value={outstationOneWayReturnAllowance}
          onChangeText={setOutstationOneWayReturnAllowance}
          keyboardType="numeric"
          placeholder="500"
        />

        <FormInput
          label={t('outstationIncludedKmField')}
          value={outstationIncludedKmPerDay}
          onChangeText={setOutstationIncludedKmPerDay}
          keyboardType="numeric"
          placeholder="250"
        />

        <FormInput
          label={t('outstationExtraKmRateField')}
          value={outstationExtraKmRate}
          onChangeText={setOutstationExtraKmRate}
          keyboardType="numeric"
          placeholder="3"
        />

        <FormInput
          label={t('suvMultiplierField')}
          value={suvMultiplier}
          onChangeText={setSuvMultiplier}
          keyboardType="numeric"
          placeholder="1.15"
        />

        <FormInput
          label={t('luxuryMultiplierField')}
          value={luxuryMultiplier}
          onChangeText={setLuxuryMultiplier}
          keyboardType="numeric"
          placeholder="1.3"
        />
      </BaseCard>

      {/* ESCROW & DEPOSIT CANCELLATION RULES */}
      <BaseCard style={styles.sectionCard}>
        <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>{t('adminRateSec5')}</Text>

        <FormInput
          label={t('confirmationDepositField')}
          value={confirmationDepositAmount}
          onChangeText={setConfirmationDepositAmount}
          keyboardType="numeric"
          placeholder="200"
        />

        <FormInput
          label={t('platformBookingFeeField')}
          value={platformBookingFee}
          onChangeText={setPlatformBookingFee}
          keyboardType="numeric"
          placeholder="10"
        />

        <FormInput
          label={t('freeCancellationHoursField')}
          value={freeCancellationHours}
          onChangeText={setFreeCancellationHours}
          keyboardType="numeric"
          placeholder="8"
        />

        <FormInput
          label={t('sameDayGraceMinutesField')}
          value={sameDayGraceMinutes}
          onChangeText={setSameDayGraceMinutes}
          keyboardType="numeric"
          placeholder="15"
        />

        <FormInput
          label={t('paymentWindowMinutesField')}
          value={paymentWindowMinutes}
          onChangeText={setPaymentWindowMinutes}
          keyboardType="numeric"
          placeholder="30"
        />
      </BaseCard>

      {/* ACTION BUTTON */}
      <PrimaryButton
        title={saving ? t('saving') : t('publishEnforceRatesBtn')}
        onPress={handleSave}
        disabled={saving}
        style={styles.saveBtn}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: 12, fontSize: 14 },
  bannerCard: { borderWidth: 1, marginBottom: theme.spacing.md },
  bannerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bannerTitle: { fontSize: 16, fontWeight: 'bold' },
  activePill: { backgroundColor: '#10B981', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  activePillText: { color: '#FFFFFF', fontSize: 10, fontWeight: 'bold' },
  bannerSub: { fontSize: 12, marginTop: 4 },
  bannerNotice: { fontSize: 12, marginTop: 8, fontStyle: 'italic' },
  sectionCard: { marginBottom: theme.spacing.md },
  sectionHeading: { fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
  saveBtn: { marginTop: 8, marginBottom: theme.spacing.xl },
});
