import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { CalendarPlus, Info } from 'lucide-react-native';
import { theme } from '../theme';
import { Booking } from '../types';
import { BottomSheetModal } from './BottomSheetModal';
import { SheetScrollView } from './KeyboardAwareScrollView';
import { PrimaryButton } from './PrimaryButton';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { formatCurrency } from '../utils/pricingUtils';
import { formatIsoToDisplay, parseDateToParts } from '../utils/scheduleUtils';
import { addDaysToIsoDate } from '../utils/tripDateGateUtils';
import {
  MAX_EXTENSION_BONUS_AMOUNT,
  calculateTripExtensionQuote,
  resolveBookingStartEndIso,
} from '../utils/tripExtensionUtils';

interface TripExtensionModalProps {
  visible: boolean;
  onClose: () => void;
  booking: Booking;
  submitting?: boolean;
  onSubmit: (payload: { newEndDate: string; extraBonusAmount: number; note: string }) => void;
}

function isoToLocalDate(iso: string): Date {
  const parts = parseDateToParts(iso);
  if (!parts) return new Date();
  return new Date(parts.year, parts.month - 1, parts.day, 12, 0, 0);
}

function localDateToIso(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const TripExtensionModal: React.FC<TripExtensionModalProps> = ({
  visible,
  onClose,
  booking,
  submitting = false,
  onSubmit,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const { endIso } = resolveBookingStartEndIso(booking);
  const baseEndIso = endIso || localDateToIso(new Date());
  const minNewEndIso = addDaysToIsoDate(baseEndIso, 1);

  const [newEndDate, setNewEndDate] = useState(minNewEndIso);
  const [showPicker, setShowPicker] = useState(false);
  const [bonusInput, setBonusInput] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (visible) {
      setNewEndDate(minNewEndIso);
      setBonusInput('');
      setNote('');
      setShowPicker(false);
    }
  }, [visible, minNewEndIso]);

  const quoteResult = useMemo(
    () => calculateTripExtensionQuote(booking, newEndDate, bonusInput),
    [booking, newEndDate, bonusInput]
  );

  const quote = quoteResult.ok ? quoteResult.quote : null;

  const quickDays = [1, 2, 3];

  const handleConfirm = () => {
    if (!quote || submitting) return;
    onSubmit({
      newEndDate: quote.newEndDate,
      extraBonusAmount: quote.extraBonusAmount,
      note: note.trim(),
    });
  };

  const renderError = () => {
    if (quoteResult.ok) return null;
    if (quoteResult.error === 'bonus_too_high') {
      return t('extErrBonusMax', { max: formatCurrency(MAX_EXTENSION_BONUS_AMOUNT) });
    }
    if (quoteResult.error === 'invalid_bonus') {
      return t('extErrBonusInvalid');
    }
    if (quoteResult.error === 'date_not_later') {
      return t('extErrDateNotLater');
    }
    if (quoteResult.error === 'too_many_days') {
      return t('extErrTooManyDays');
    }
    return t('extErrGeneric');
  };

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title={t('extModalTitle')}
    >
      <SheetScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {t('extModalSubtitle', { date: formatIsoToDisplay(baseEndIso) })}
        </Text>

        {booking.completionConfirmation?.status === 'pending' && (
          <View style={[styles.errorBox, { backgroundColor: colors.infoSoft, marginTop: 0, marginBottom: theme.spacing.sm }]}>
            <Info size={16} color={colors.infoSoftText} />
            <Text style={[styles.errorText, { color: colors.infoSoftText }]}>
              {t('extCancelsCompletionBanner', { date: formatIsoToDisplay(newEndDate) })}
            </Text>
          </View>
        )}

        {/* Quick Pills */}
        <Text style={[styles.label, { color: colors.textPrimary }]}>{t('extSelectNewEndDate')}</Text>
        <View style={styles.quickRow}>
          {quickDays.map((days) => {
            const targetIso = addDaysToIsoDate(baseEndIso, days);
            const active = newEndDate === targetIso;
            return (
              <Pressable
                key={`ext-${days}`}
                onPress={() => setNewEndDate(targetIso)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[
                  styles.quickPill,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceSunken,
                    borderColor: active ? colors.primary : colors.borderSubtle,
                  },
                ]}
              >
                <Text style={[styles.quickPillText, { color: active ? colors.textOnPrimary : colors.textPrimary }]}>
                  {t('extQuickAddDays', { count: days })}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => setShowPicker(true)}
            accessibilityRole="button"
            style={[styles.quickPill, { backgroundColor: colors.surfaceSunken, borderColor: colors.borderStrong }]}
          >
            <CalendarPlus size={14} color={colors.primary} />
            <Text style={[styles.quickPillText, { color: colors.primary }]}>{t('extPickDate')}</Text>
          </Pressable>
        </View>

        <View style={[styles.selectedDateBox, { backgroundColor: colors.surfaceSunken, borderColor: colors.borderSubtle }]}>
          <Text style={[styles.selectedDateText, theme.tabularNums, { color: colors.textPrimary }]}>
            {`${formatIsoToDisplay(baseEndIso)}  →  ${formatIsoToDisplay(newEndDate)}`}
          </Text>
        </View>

        {showPicker && (
          <DateTimePicker
            value={isoToLocalDate(newEndDate)}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            minimumDate={isoToLocalDate(minNewEndIso)}
            onChange={(_event, selectedDate) => {
              setShowPicker(false);
              if (selectedDate) {
                setNewEndDate(localDateToIso(selectedDate));
              }
            }}
          />
        )}

        {/* Optional Bonus Increase */}
        <Text style={[styles.label, styles.sectionGap, { color: colors.textPrimary }]}>
          {t('extOptionalBonusLabel')}
        </Text>
        <View style={[styles.inputWrap, { backgroundColor: colors.inputBackground, borderColor: colors.borderSubtle }]}>
          <Text style={[styles.prefix, { color: colors.textSecondary }]}>+₹</Text>
          <TextInput
            value={bonusInput}
            onChangeText={(v) => setBonusInput(v.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            maxLength={5}
            placeholder="0"
            placeholderTextColor={colors.inputPlaceholder}
            style={[styles.input, theme.tabularNums, { color: colors.inputText }]}
            accessibilityLabel={t('extOptionalBonusLabel')}
          />
        </View>
        <Text style={[styles.helper, { color: colors.textSecondary }]}>{t('extOptionalBonusHelper')}</Text>

        {/* Note */}
        <Text style={[styles.label, styles.sectionGap, { color: colors.textPrimary }]}>{t('extNoteLabel')}</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder={t('extNotePlaceholder')}
          placeholderTextColor={colors.inputPlaceholder}
          maxLength={240}
          multiline
          style={[
            styles.noteInput,
            { backgroundColor: colors.inputBackground, borderColor: colors.borderSubtle, color: colors.inputText },
          ]}
        />

        {/* Breakdown Card */}
        {quote ? (
          <View style={[styles.breakdownBox, { backgroundColor: colors.surfaceTinted, borderColor: colors.borderSubtle }]}>
            <Text style={[styles.breakdownTitle, { color: colors.textPrimary }]}>{t('extBreakdownTitle')}</Text>
            <Row
              label={t('extExtraDaysLabel', { count: quote.addedDays, rate: formatCurrency(quote.dailyRateUsed) })}
              value={formatCurrency(quote.dailyRateUsed * quote.addedDays)}
            />
            {quote.foodAllowanceAdded > 0 && (
              <Row
                label={t('extFoodAddedLabel', { count: quote.addedDays, rate: formatCurrency(quote.foodAllowancePerDayUsed) })}
                value={formatCurrency(quote.foodAllowanceAdded)}
              />
            )}
            {quote.extraBonusAmount > 0 && (
              <Row label={t('extBonusAddedLabel')} value={`+${formatCurrency(quote.extraBonusAmount)}`} />
            )}
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <Row label={t('extCurrentTotalLabel')} value={formatCurrency(quote.currentTotalAmount)} />
            <Row label={t('extNewTotalLabel')} value={formatCurrency(quote.proposedTotalAmount)} strong />
            {quote.depositTotal > 0 && (
              <Row
                label={t('extDepositPaidLabel', {
                  advance: formatCurrency(quote.driverDepositAdvance),
                  fee: formatCurrency(quote.platformFee),
                })}
                value={`-${formatCurrency(quote.driverDepositAdvance)}`}
              />
            )}
            <Row label={t('extNewBalanceLabel')} value={formatCurrency(quote.newBalanceDue)} strong highlight />
          </View>
        ) : (
          <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
            <Info size={16} color={colors.dangerSoftText} />
            <Text style={[styles.errorText, { color: colors.dangerSoftText }]}>{renderError()}</Text>
          </View>
        )}

        <PrimaryButton
          title={submitting ? t('loading') : t('extSendRequestBtn')}
          onPress={handleConfirm}
          disabled={!quote || submitting}
          loading={submitting}
          fullWidth
          style={styles.submitBtn}
        />
      </SheetScrollView>
    </BottomSheetModal>
  );
};

const Row = ({
  label,
  value,
  strong,
  highlight,
}: {
  label: string;
  value: string;
  strong?: boolean;
  highlight?: boolean;
}) => {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row}>
      <Text
        style={[
          strong ? styles.rowLabelStrong : styles.rowLabel,
          { color: strong ? colors.textPrimary : colors.textSecondary },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          strong ? styles.rowValueStrong : styles.rowValue,
          theme.tabularNums,
          { color: highlight ? colors.primary : colors.textPrimary },
        ]}
      >
        {value}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  scroll: { maxHeight: 520 },
  scrollContent: { paddingBottom: theme.spacing.lg },
  subtitle: { ...theme.typography.small, marginBottom: theme.spacing.md },
  label: { ...theme.typography.label, marginBottom: theme.spacing.xs },
  sectionGap: { marginTop: theme.spacing.md },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xxs,
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    minHeight: 36,
  },
  quickPillText: { ...theme.typography.small, fontWeight: '600' },
  selectedDateBox: {
    marginTop: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  selectedDateText: { ...theme.typography.label, fontWeight: '700' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: theme.minTouch,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  prefix: { ...theme.typography.subheading, fontWeight: '700' },
  input: { flex: 1, ...theme.typography.subheading, fontWeight: '700', paddingVertical: theme.spacing.xs },
  helper: { ...theme.typography.micro, marginTop: theme.spacing.xxs },
  noteInput: {
    minHeight: 68,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.sm,
    ...theme.typography.bodyMd,
    textAlignVertical: 'top',
  },
  breakdownBox: {
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    gap: theme.spacing.xs,
  },
  breakdownTitle: { ...theme.typography.label, marginBottom: theme.spacing.xxs },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: theme.spacing.xxs },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: theme.spacing.sm },
  rowLabel: { ...theme.typography.small, flex: 1 },
  rowLabelStrong: { ...theme.typography.label, flex: 1 },
  rowValue: { ...theme.typography.small, fontWeight: '600', flexShrink: 0, textAlign: 'right' },
  rowValueStrong: { ...theme.typography.label, fontWeight: '700', flexShrink: 0, textAlign: 'right' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    marginTop: theme.spacing.md,
  },
  errorText: { ...theme.typography.small, flex: 1 },
  submitBtn: { marginTop: theme.spacing.md },
});
