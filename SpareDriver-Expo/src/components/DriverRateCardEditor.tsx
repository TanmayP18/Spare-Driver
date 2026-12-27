import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { IndianRupee, Info, Lock } from 'lucide-react-native';
import { theme } from '../theme';
import { AppCard } from './AppCard';
import { IconBadge } from './IconBadge';
import { PrimaryButton } from './PrimaryButton';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { appAlert } from '../utils/appDialog';
import { DriverSummary, StandardRateCard } from '../types';
import { RateCardService } from '../services/rateCardService';
import { DriverService } from '../services/driverService';
import {
  FOOD_ALLOWANCE_PER_DAY,
  MAX_DAILY_RATE_CAP,
  NIGHT_CHARGE,
  OVERTIME_PER_HOUR,
  RateFieldErrorCode,
  RateTierKey,
  getAdminMinRates,
  inspectDriverRateCard,
  validateDriverRateCard,
} from '../utils/rateCardUtils';
import { actionErrorKey } from '../utils/actionErrorText';
import { createSubmitLock } from '../utils/submitGuard';

interface DriverRateCardEditorProps {
  driver: DriverSummary;
  onSaved?: (updated: DriverSummary) => void;
}

export const DriverRateCardEditor: React.FC<DriverRateCardEditorProps> = ({ driver, onSaved }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [adminCard, setAdminCard] = useState<StandardRateCard>(RateCardService.getCachedRateCard());
  const floors = useMemo(() => getAdminMinRates(adminCard), [adminCard]);
  const inspected = useMemo(() => inspectDriverRateCard(driver, floors), [driver, floors]);

  const [localInput, setLocalInput] = useState(String(inspected.effective.local));
  const [multiDayInput, setMultiDayInput] = useState(String(inspected.effective.multiDay));
  const [outstationInput, setOutstationInput] = useState(String(inspected.effective.outstation));
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<RateTierKey, RateFieldErrorCode>>>({});
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(createSubmitLock()).current;

  useEffect(() => {
    let active = true;
    RateCardService.getRateCard()
      .then((card) => {
        if (active && card) setAdminCard(card);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setLocalInput(String(inspected.effective.local));
    setMultiDayInput(String(inspected.effective.multiDay));
    setOutstationInput(String(inspected.effective.outstation));
  }, [inspected.effective.local, inspected.effective.multiDay, inspected.effective.outstation]);

  const errorMessageFor = (tier: RateTierKey, code?: RateFieldErrorCode): string | null => {
    if (!code) return null;
    if (code === 'below_min') {
      return t('driverRateErrBelowMin', { min: floors[tier] });
    }
    if (code === 'above_max') {
      return t('driverRateErrAboveMax', { max: MAX_DAILY_RATE_CAP });
    }
    return t('driverRateErrInvalid');
  };

  const handleSave = async () => {
    if (saving) return;
    const result = validateDriverRateCard(
      { local: localInput, multiDay: multiDayInput, outstation: outstationInput },
      floors
    );
    if (!result.ok || !result.values) {
      setFieldErrors(result.errors);
      appAlert(t('error'), t('driverRateFixErrors'), undefined, { variant: 'warning' });
      return;
    }

    if (!saveLock.acquire()) return;
    setFieldErrors({});
    setSaving(true);
    try {
      const updated = await DriverService.updateDriverRateCard(driver.id, result.values);
      if (updated && onSaved) onSaved(updated);
      appAlert(t('success'), t('driverRateSavedMsg'), undefined, { variant: 'success' });
    } catch (e: any) {
      appAlert(t('error'), t(actionErrorKey(e, 'driverRateSaveFailed')), undefined, { variant: 'danger' });
    } finally {
      saveLock.release();
      setSaving(false);
    }
  };

  const fields: {
    key: RateTierKey;
    label: string;
    value: string;
    onChange: (v: string) => void;
    floor: number;
  }[] = [
    {
      key: 'local',
      label: t('driverRateLocalLabel'),
      value: localInput,
      onChange: (v) => {
        setLocalInput(v.replace(/[^0-9]/g, ''));
        if (fieldErrors.local) setFieldErrors((p) => ({ ...p, local: undefined }));
      },
      floor: floors.local,
    },
    {
      key: 'multiDay',
      label: t('driverRateMultiDayLabel'),
      value: multiDayInput,
      onChange: (v) => {
        setMultiDayInput(v.replace(/[^0-9]/g, ''));
        if (fieldErrors.multiDay) setFieldErrors((p) => ({ ...p, multiDay: undefined }));
      },
      floor: floors.multiDay,
    },
    {
      key: 'outstation',
      label: t('driverRateOutstationLabel'),
      value: outstationInput,
      onChange: (v) => {
        setOutstationInput(v.replace(/[^0-9]/g, ''));
        if (fieldErrors.outstation) setFieldErrors((p) => ({ ...p, outstation: undefined }));
      },
      floor: floors.outstation,
    },
  ];

  const fixedItems = [
    t('driverRateFixedOvertime', { rate: adminCard.extraHourRate ?? OVERTIME_PER_HOUR }),
    t('driverRateFixedFood', { rate: adminCard.foodAllowancePerDay ?? FOOD_ALLOWANCE_PER_DAY }),
    t('driverRateFixedNight', { rate: NIGHT_CHARGE }),
  ];

  return (
    <AppCard variant="elevated" padding="md">
      <View style={styles.headerRow}>
        <IconBadge icon={IndianRupee} tone="primary" size="sm" />
        <View style={styles.headerCopy}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{t('driverRateCardTitle')}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t('driverRateCardSub')}</Text>
        </View>
      </View>

      {inspected.liftedFields.length > 0 && (
        <View style={[styles.liftedNotice, { backgroundColor: colors.infoSoft }]}>
          <Info size={16} color={colors.infoSoftText} />
          <Text style={[styles.liftedNoticeText, { color: colors.infoSoftText }]}>
            {t('driverRateFloorLiftedNotice')}
          </Text>
        </View>
      )}

      <View style={styles.fieldsWrap}>
        {fields.map((field) => {
          const errMsg = errorMessageFor(field.key, fieldErrors[field.key]);
          return (
            <View key={field.key} style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>{field.label}</Text>
                <Text style={[styles.helperBounds, theme.tabularNums, { color: colors.textSecondary }]}>
                  {t('driverRateBoundsHelper', {
                    min: field.floor.toLocaleString('en-IN'),
                    max: MAX_DAILY_RATE_CAP.toLocaleString('en-IN'),
                  })}
                </Text>
              </View>
              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: colors.inputBackground,
                    borderColor: errMsg ? colors.danger : colors.borderSubtle,
                  },
                ]}
              >
                <Text style={[styles.rupeePrefix, { color: colors.textSecondary }]}>₹</Text>
                <TextInput
                  value={field.value}
                  onChangeText={field.onChange}
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholder={String(field.floor)}
                  placeholderTextColor={colors.inputPlaceholder}
                  style={[styles.input, theme.tabularNums, { color: colors.inputText }]}
                  accessibilityLabel={field.label}
                  testID={`driver-rate-input-${field.key}`}
                />
              </View>
              {errMsg ? (
                <Text style={[styles.errorText, { color: colors.danger }]}>{errMsg}</Text>
              ) : null}
            </View>
          );
        })}
      </View>

      <View style={styles.fixedSection}>
        <View style={styles.fixedHeader}>
          <Lock size={14} color={colors.textSecondary} />
          <Text style={[styles.fixedLabel, { color: colors.textSecondary }]}>
            {t('driverRateFixedSectionLabel')}
          </Text>
        </View>
        <View style={styles.pillRow}>
          {fixedItems.map((label) => (
            <View key={label} style={[styles.fixedPill, { backgroundColor: colors.surfaceSunken }]}>
              <Text style={[styles.fixedPillText, theme.tabularNums, { color: colors.textSecondary }]}>
                {label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <PrimaryButton
        title={saving ? t('saving') : t('driverRateSaveBtn')}
        onPress={handleSave}
        loading={saving}
        disabled={saving}
        fullWidth
        style={styles.saveBtn}
        testID="driver-rate-save-btn"
      />
    </AppCard>
  );
};

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  headerCopy: { flex: 1 },
  title: { ...theme.typography.subheading },
  subtitle: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  liftedNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.xs,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    marginTop: theme.spacing.sm,
  },
  liftedNoticeText: { ...theme.typography.small, flex: 1 },
  fieldsWrap: { marginTop: theme.spacing.md, gap: theme.spacing.sm },
  fieldGroup: { gap: theme.spacing.xxs },
  labelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: theme.spacing.xs,
  },
  fieldLabel: { ...theme.typography.label, flexShrink: 1 },
  helperBounds: { ...theme.typography.micro, flexShrink: 0 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: theme.minTouch,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  rupeePrefix: { ...theme.typography.subheading, fontWeight: '600' },
  input: {
    flex: 1,
    ...theme.typography.subheading,
    fontWeight: '700',
    paddingVertical: theme.spacing.xs,
  },
  errorText: { ...theme.typography.small },
  fixedSection: { marginTop: theme.spacing.md, gap: theme.spacing.xs },
  fixedHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  fixedLabel: { ...theme.typography.micro, fontWeight: '700' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs },
  fixedPill: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
  },
  fixedPillText: { ...theme.typography.micro },
  saveBtn: { marginTop: theme.spacing.md },
});
