import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { DriverService } from '../../services/driverService';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const EditDriverProfile = ({ route, navigation }: any) => {
  const { profile } = route.params;
  const [name, setName] = useState(profile.name || '');
  const [about, setAbout] = useState(profile.about || '');
  const [experience, setExperience] = useState((profile.experienceYears || 0).toString());
  
  // Daily pricing fields
  const [dailyRateLocal, setDailyRateLocal] = useState(
    (profile.dailyRateLocal || (profile.indicativeRate ? profile.indicativeRate * 8 : 800)).toString()
  );
  const [dailyRateOutstation, setDailyRateOutstation] = useState(
    (profile.dailyRateOutstation || 1000).toString()
  );
  const [multiDayDailyRate, setMultiDayDailyRate] = useState(
    (profile.multiDayDailyRate || '').toString()
  );
  const [extraHourRate, setExtraHourRate] = useState(
    (profile.extraHourRate || 100).toString()
  );
  const [advanceDepositRequired, setAdvanceDepositRequired] = useState(
    (profile.advanceDepositRequired || '').toString()
  );
  const [customTerms, setCustomTerms] = useState(profile.customTerms || '');
  const [distanceRatePerKm, setDistanceRatePerKm] = useState(
    (profile.distanceRatePerKm || 0).toString()
  );

  const [localRateError, setLocalRateError] = useState('');
  const [outstationRateError, setOutstationRateError] = useState('');
  const [saving, setSaving] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const handleLocalRateChange = (text: string) => {
    setDailyRateLocal(text);
    const num = parseFloat(text);
    if (!text.trim()) {
      setLocalRateError('Local daily rate is required.');
    } else if (isNaN(num) || num <= 0) {
      setLocalRateError('Enter a valid daily rate greater than 0.');
    } else {
      setLocalRateError('');
    }
  };

  const handleOutstationRateChange = (text: string) => {
    setDailyRateOutstation(text);
    const num = parseFloat(text);
    if (!text.trim()) {
      setOutstationRateError('Outstation daily rate is required.');
    } else if (isNaN(num) || num <= 0) {
      setOutstationRateError('Enter a valid outstation daily rate.');
    } else {
      setOutstationRateError('');
    }
  };

  const isFormValid =
    !localRateError &&
    !outstationRateError &&
    dailyRateLocal.trim() !== '' &&
    dailyRateOutstation.trim() !== '';

  const handleSave = async () => {
    if (!isFormValid) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      Alert.alert(t('error'), 'Name cannot be empty.');
      return;
    }
    if (!/[a-zA-Z\u00C0-\u017F]/.test(trimmedName)) {
      Alert.alert(t('error'), 'Name must contain at least one alphabetic character.');
      return;
    }

    const localNum = Math.round(parseFloat(dailyRateLocal));
    const outstationNum = Math.round(parseFloat(dailyRateOutstation));
    const multiDayNum = parseFloat(multiDayDailyRate) ? Math.round(parseFloat(multiDayDailyRate)) : undefined;
    const extraHourNum = Math.round(parseFloat(extraHourRate) || 0);
    const advanceDepositNum = parseFloat(advanceDepositRequired) ? Math.round(parseFloat(advanceDepositRequired)) : undefined;
    const distanceKmNum = parseFloat(distanceRatePerKm) || 0;

    setSaving(true);
    try {
      await DriverService.updateProfile(profile.id, {
        name: trimmedName,
        about,
        experienceYears: parseInt(experience, 10) || 0,
        dailyRateLocal: localNum,
        dailyRateOutstation: outstationNum,
        multiDayDailyRate: multiDayNum,
        extraHourRate: extraHourNum,
        advanceDepositRequired: advanceDepositNum,
        customTerms: customTerms.trim() || undefined,
        distanceRatePerKm: distanceKmNum,
        // Backward compatibility: keep indicativeRate as localNum / 8
        indicativeRate: Math.round(localNum / 8),
      });
      setSaving(false);
      Alert.alert(t('success') || 'Success', 'Daily rates and profile updated successfully.', [
        { text: t('ok') || 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e: any) {
      setSaving(false);
      Alert.alert(t('error'), e.message || 'Failed to update profile.');
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <FormInput label={t('fullName')} value={name} onChangeText={setName} />
      <FormInput
        label={t('yearsOfExp')}
        value={experience}
        onChangeText={setExperience}
        keyboardType="numeric"
      />

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('basicRatePerDay')} ({t('localWithinCity')})</Text>
        <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
          Spare Driver operates primarily on daily pricing.
        </Text>
      </View>

      <FormInput
        label={t('localDayRate')}
        placeholder="e.g. 800"
        value={dailyRateLocal}
        onChangeText={handleLocalRateChange}
        keyboardType="numeric"
        error={localRateError}
      />

      <FormInput
        label={t('outstationDayRate')}
        placeholder="e.g. 1000"
        value={dailyRateOutstation}
        onChangeText={handleOutstationRateChange}
        keyboardType="numeric"
        error={outstationRateError}
      />

      <FormInput
        label={t('multiDayDailyRateLabel')}
        placeholder="e.g. 900"
        value={multiDayDailyRate}
        onChangeText={setMultiDayDailyRate}
        keyboardType="numeric"
      />

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Rate Card Options & Extensions</Text>
        <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
          Configure custom terms, deposit preferences, and extension hourly rates.
        </Text>
      </View>

      <FormInput
        label={t('extraHourRate')}
        placeholder="e.g. 100"
        value={extraHourRate}
        onChangeText={setExtraHourRate}
        keyboardType="numeric"
      />

      <FormInput
        label={t('advanceRequiredLabel')}
        placeholder="e.g. 200 (Optional)"
        value={advanceDepositRequired}
        onChangeText={setAdvanceDepositRequired}
        keyboardType="numeric"
      />

      <FormInput
        label={t('customTermsLabel')}
        placeholder="e.g. Midnight return applies, toll to be paid by customer"
        value={customTerms}
        onChangeText={setCustomTerms}
        multiline
        style={{ height: 60, textAlignVertical: 'top' }}
      />

      <FormInput
        label="About Me"
        value={about}
        onChangeText={setAbout}
        multiline
        style={{ height: 80, textAlignVertical: 'top' }}
      />

      <PrimaryButton
        title={saving ? t('loading') : t('saveChanges')}
        onPress={handleSave}
        disabled={saving || !isFormValid}
        style={styles.btn}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.lg },
  sectionHeader: { marginTop: theme.spacing.md, marginBottom: theme.spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  sectionSubtitle: { fontSize: 12, marginTop: 2, marginBottom: 8 },
  btn: { marginTop: theme.spacing.xl, marginBottom: theme.spacing.xxl },
});