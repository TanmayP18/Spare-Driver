import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { CalendarDays, Radio } from 'lucide-react-native';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { PreferredDriversService } from '../../services/preferredDriversService';
import { TravelCompanyService } from '../../services/travelCompanyService';
import { theme } from '../../theme';
import { appAlert } from '../../utils/appDialog';
import { formatIsoToDisplay } from '../../utils/scheduleUtils';
import {
  FleetBroadcastAudience,
  MAX_BROADCAST_AREA_LENGTH,
  MAX_BROADCAST_DRIVERS,
  MAX_BROADCAST_NOTES_LENGTH,
  MAX_BROADCAST_TITLE_LENGTH,
  TravelCompanyProfile,
  validateFleetBroadcast,
} from '../../utils/travelCompanyUtils';
import { BottomSheetModal } from '../BottomSheetModal';
import { FormInput } from '../FormInput';
import { SheetScrollView } from '../KeyboardAwareScrollView';
import { OptionChips } from '../OptionChips';
import { PrimaryButton } from '../PrimaryButton';

interface FleetBroadcastModalProps {
  visible: boolean;
  company: TravelCompanyProfile;
  onClose: () => void;
}

const EMPTY = {
  title: '',
  drivers: '2',
  cars: '2',
  startDate: '',
  endDate: '',
  pickupArea: '',
  dropArea: '',
  tripType: 'outstation' as 'local' | 'outstation',
  notes: '',
  audience: 'outstation_pool' as FleetBroadcastAudience,
};

const pad = (n: number) => String(n).padStart(2, '0');
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return y && m && d ? new Date(y, m - 1, d) : new Date();
};
const digits = (text: string) => text.replace(/[^0-9]/g, '');

/** Posts one requirement for several cars and drivers. */
export const FleetBroadcastModal: React.FC<FleetBroadcastModalProps> = ({ visible, company, onClose }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [form, setForm] = useState(EMPTY);
  const [picker, setPicker] = useState<'startDate' | 'endDate' | null>(null);
  const [preferredIds, setPreferredIds] = useState<string[]>([]);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setForm(EMPTY);
    setErrorKey(null);
    setPicker(null);
    PreferredDriversService.getPreferredDriverIds(company.id).then((ids) => {
      setPreferredIds(ids);
      if (ids.length > 0) setForm((prev) => ({ ...prev, audience: 'preferred' }));
    });
  }, [visible, company.id]);

  const patch = (next: Partial<typeof EMPTY>) => {
    setErrorKey(null);
    setForm((prev) => ({ ...prev, ...next }));
  };

  const onDate = (event: DateTimePickerEvent, date?: Date) => {
    const field = picker;
    if (Platform.OS !== 'ios') setPicker(null);
    if (event.type === 'dismissed' || !date || !field) return;
    const iso = toIso(date);
    if (field === 'startDate') patch({ startDate: iso, endDate: form.endDate < iso ? iso : form.endDate });
    else patch({ endDate: iso });
  };

  const submit = async () => {
    if (saving) return;
    const input = {
      title: form.title.trim(),
      driversNeeded: Number(form.drivers),
      carCount: Number(form.cars),
      startDate: form.startDate,
      endDate: form.endDate,
      pickupArea: form.pickupArea.trim(),
      dropArea: form.dropArea.trim(),
      tripType: form.tripType,
      notes: form.notes.trim(),
      audience: form.audience,
      targetDriverIds: form.audience === 'preferred' ? preferredIds : [],
    };
    const check = validateFleetBroadcast(input);
    if (!check.valid) return setErrorKey(check.errorKey);
    if (input.carCount < 1 || input.carCount > MAX_BROADCAST_DRIVERS) return setErrorKey('fbErrDrivers');
    if (input.audience === 'preferred' && preferredIds.length === 0) return setErrorKey('fbErrNoPreferred');
    setSaving(true);
    try {
      await TravelCompanyService.createFleetBroadcast(company, input);
      onClose();
    } catch {
      appAlert(t('error'), t('fbPostFailed'), undefined, { variant: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  const renderDate = (field: 'startDate' | 'endDate') => (
    <View style={styles.flex}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{t(field)}</Text>
      <Pressable
        onPress={() => setPicker(field)}
        accessibilityRole="button"
        accessibilityLabel={t(field)}
        style={[styles.date, { backgroundColor: colors.inputBackground, borderColor: colors.border }]}
      >
        <CalendarDays size={16} color={colors.primary} />
        <Text style={[styles.dateText, { color: form[field] ? colors.inputText : colors.inputPlaceholder }]}>
          {form[field] ? formatIsoToDisplay(form[field]) : t(field)}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <BottomSheetModal visible={visible} onClose={onClose} title={t('fbModalTitle')} subtitle={t('fbModalSub')}>
      <SheetScrollView>
        <FormInput
          label={t('fbTitleLabel')}
          value={form.title}
          onChangeText={(title) => patch({ title })}
          placeholder={t('fbTitlePlaceholder')}
          maxLength={MAX_BROADCAST_TITLE_LENGTH}
        />
        <View style={styles.row}>
          <FormInput
            label={t('fbDriversLabel')}
            value={form.drivers}
            onChangeText={(text) => patch({ drivers: digits(text) })}
            keyboardType="number-pad"
            maxLength={2}
            containerStyle={styles.flex}
          />
          <FormInput
            label={t('fbCarsLabel')}
            value={form.cars}
            onChangeText={(text) => patch({ cars: digits(text) })}
            keyboardType="number-pad"
            maxLength={2}
            containerStyle={styles.flex}
          />
        </View>
        <View style={[styles.row, styles.gap]}>
          {renderDate('startDate')}
          {renderDate('endDate')}
        </View>
        {picker ? (
          <DateTimePicker
            value={fromIso(form[picker] || form.startDate)}
            mode="date"
            minimumDate={picker === 'endDate' && form.startDate ? fromIso(form.startDate) : new Date()}
            onChange={onDate}
          />
        ) : null}
        <OptionChips
          label={t('tripType')}
          options={[
            { key: 'outstation' as const, label: t('outstation') },
            { key: 'local' as const, label: t('localWithinCity') },
          ]}
          selected={form.tripType}
          onSelect={(tripType) => patch({ tripType })}
        />
        <FormInput
          label={t('fbPickupLabel')}
          value={form.pickupArea}
          onChangeText={(pickupArea) => patch({ pickupArea })}
          maxLength={MAX_BROADCAST_AREA_LENGTH}
        />
        <FormInput
          label={t('fbDropLabel')}
          value={form.dropArea}
          onChangeText={(dropArea) => patch({ dropArea })}
          maxLength={MAX_BROADCAST_AREA_LENGTH}
        />
        <FormInput
          label={t('fbNotesLabel')}
          value={form.notes}
          onChangeText={(notes) => patch({ notes })}
          maxLength={MAX_BROADCAST_NOTES_LENGTH}
          multiline
        />
        <OptionChips
          label={t('fbAudienceLabel')}
          options={[
            { key: 'preferred' as const, label: t('fbAudience_preferred', { count: preferredIds.length }) },
            { key: 'outstation_pool' as const, label: t('fbAudience_outstation_pool') },
          ]}
          selected={form.audience}
          onSelect={(audience) => patch({ audience })}
        />
        {errorKey ? <Text style={[styles.error, { color: colors.danger }]}>{t(errorKey)}</Text> : null}
        <PrimaryButton
          title={t('fbPostBtn')}
          icon={Radio}
          onPress={submit}
          loading={saving}
          disabled={saving}
          fullWidth
          testID="fleet-broadcast-post"
        />
      </SheetScrollView>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: theme.spacing.sm },
  gap: { marginBottom: theme.spacing.md },
  label: { ...theme.typography.small, marginBottom: theme.spacing.xs },
  date: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: theme.minTouch,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
  },
  dateText: { ...theme.typography.bodyMd, flexShrink: 1 },
  error: { ...theme.typography.small, marginBottom: theme.spacing.sm },
});
