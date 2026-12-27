import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { CalendarDays, Clock, LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { makeShadow, theme } from '../theme';
import {
  QUICK_TIME_SLOTS,
  formatScheduleCardDate,
  getQuickDateOptions,
  getTripDurationDays,
  isTimeSlotSelected,
  isoToPickerDate,
  pickerDateToIso,
  timeSlotToDate,
} from '../utils/schedulePickerUtils';
import { formatMinutesToTime } from '../utils/scheduleUtils';
import { getTodayIST } from '../utils/tripDateGateUtils';
import { AppText as Text } from './AppText';
import { GradientBackdrop } from './GradientSurface';
import { IconBadge } from './IconBadge';

interface ScheduleChipProps {
  label: string;
  sub?: string;
  selected?: boolean;
  onPress: () => void;
  grow?: boolean;
  testID?: string;
}

/** Tappable date or time pill. The selected one carries the CTA gradient. */
export const ScheduleChip: React.FC<ScheduleChipProps> = ({ label, sub, selected = false, onPress, grow, testID }) => {
  const { colors } = useAppTheme();
  const fg = selected ? colors.textOnPrimary : colors.textPrimary;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={sub ? `${label}, ${sub}` : label}
      testID={testID}
      style={({ pressed }) => [
        styles.chip,
        grow && styles.grow,
        {
          backgroundColor: colors.surfaceSunken,
          borderColor: selected ? colors.primary : colors.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      {selected ? <GradientBackdrop preset="primaryCta" style={styles.chipFill} /> : null}
      <Text
        style={[styles.chipText, { color: fg }]}
        numberOfLines={1}
        adjustsFontSizeToFit={grow}
        minimumFontScale={0.75}
      >
        {label}
      </Text>
      {sub ? (
        <Text style={[styles.chipSub, { color: selected ? colors.textOnPrimary : colors.textSecondary }]}>{sub}</Text>
      ) : null}
    </Pressable>
  );
};

interface ScheduleCardProps {
  icon: LucideIcon;
  label: string;
  /** Small line above the value, e.g. the weekday. */
  eyebrow?: string;
  value: string;
  /** The value is a prompt or default, not something the user picked. */
  muted?: boolean;
  error?: string | null;
  /** Without it the card is read-only. */
  onPress?: () => void;
  testID?: string;
}

export const ScheduleCard: React.FC<ScheduleCardProps> = ({
  icon,
  label,
  eyebrow,
  value,
  muted = false,
  error,
  onPress,
  testID,
}) => {
  const { colors } = useAppTheme();
  return (
    <View style={styles.cardWrap}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={onPress ? 'button' : 'text'}
        accessibilityLabel={[label, eyebrow, value].filter(Boolean).join(', ')}
        testID={testID}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : pressed ? colors.primary : colors.border,
          },
          makeShadow(1, colors.shadow),
        ]}
      >
        <GradientBackdrop preset="cardSubtle" style={styles.cardFill} />
        <View style={styles.cardHead}>
          <IconBadge icon={icon} tone="primary" size="sm" />
          <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>{label}</Text>
        </View>
        {eyebrow ? <Text style={[styles.eyebrow, { color: colors.primarySoftText }]}>{eyebrow}</Text> : null}
        <Text style={[styles.cardValue, { color: muted ? colors.textSecondary : colors.textPrimary }]}>{value}</Text>
      </Pressable>
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
    </View>
  );
};

/** A ScheduleCard that reads "Mon" over "28 Dec 2026", or a prompt while empty. */
export const ScheduleDateCard: React.FC<
  Pick<ScheduleCardProps, 'label' | 'error' | 'onPress' | 'testID'> & { iso: string | null }
> = ({ iso, ...rest }) => {
  const { t } = useLanguage();
  const parts = iso ? formatScheduleCardDate(iso) : null;
  return (
    <ScheduleCard
      icon={CalendarDays}
      eyebrow={parts?.weekday}
      value={parts ? `${parts.dayMonth} ${parts.year}` : t('schedPickDate')}
      muted={!parts}
      {...rest}
    />
  );
};

/** Pill on a line that ties the schedule cards together. */
export const ScheduleConnector: React.FC<{ label: string }> = ({ label }) => {
  const { colors } = useAppTheme();
  return (
    <View style={styles.connector}>
      <View style={[styles.line, { backgroundColor: colors.borderStrong }]} />
      <View style={[styles.connectorPill, { backgroundColor: colors.accentSoft }]}>
        <Text style={[styles.connectorText, { color: colors.accentSoftText }]}>{label}</Text>
      </View>
      <View style={[styles.line, { backgroundColor: colors.borderStrong }]} />
    </View>
  );
};

interface ScheduleDateTimePickerProps {
  /** Dates are YYYY-MM-DD, or null while nothing is picked. */
  startIso: string | null;
  onChangeStart: (iso: string) => void;
  startLabel: string;
  startError?: string | null;
  /** Shows the return date card. */
  multiDay?: boolean;
  endIso?: string | null;
  onChangeEnd?: (iso: string) => void;
  endLabel?: string;
  endError?: string | null;
  /** Shows the pickup time card and quick times. Only the hours and minutes are used. */
  time?: Date | null;
  onChangeTime?: (time: Date) => void;
  /** Shown while no time is picked; the caller books this time by default. */
  defaultTimeLabel?: string;
}

/** Quick dates, schedule cards, trip duration, and quick pickup times. */
export const ScheduleDateTimePicker: React.FC<ScheduleDateTimePickerProps> = ({
  startIso,
  onChangeStart,
  startLabel,
  startError,
  multiDay = false,
  endIso = null,
  onChangeEnd,
  endLabel = '',
  endError,
  time,
  onChangeTime,
  defaultTimeLabel = '',
}) => {
  const { t } = useLanguage();
  const [picker, setPicker] = useState<'start' | 'end' | 'time' | null>(null);

  const quickLabels = { today: t('schedToday'), tomorrow: t('schedTomorrow'), weekend: t('schedWeekend') };
  // On a Friday the weekend pill would repeat tomorrow's date.
  const quickDates = getQuickDateOptions().filter((o, i, all) => all.findIndex((x) => x.iso === o.iso) === i);
  const days = startIso && (!multiDay || endIso) ? getTripDurationDays(startIso, multiDay ? endIso : null) : null;
  const customTime = !!time && !QUICK_TIME_SLOTS.some((slot) => isTimeSlotSelected(slot, time));

  const onPicked = (event: DateTimePickerEvent, value?: Date) => {
    const field = picker;
    if (Platform.OS !== 'ios') setPicker(null);
    if (event.type === 'dismissed' || !value) return;
    if (field === 'start') onChangeStart(pickerDateToIso(value));
    else if (field === 'end') onChangeEnd?.(pickerDateToIso(value));
    else if (field === 'time') onChangeTime?.(value);
  };

  const pickerValue =
    picker === 'time'
      ? time || new Date()
      : isoToPickerDate((picker === 'end' && endIso) || startIso || getTodayIST());

  return (
    <View testID="schedule-picker">
      <View style={styles.quickRow}>
        {quickDates.map((option) => (
          <ScheduleChip
            key={option.key}
            label={quickLabels[option.key]}
            sub={option.label}
            selected={startIso === option.iso}
            onPress={() => onChangeStart(option.iso)}
            grow
            testID={`quick-date-${option.key}`}
          />
        ))}
      </View>

      <View style={styles.cardRow}>
        <ScheduleDateCard
          label={startLabel}
          iso={startIso}
          error={startError}
          onPress={() => setPicker('start')}
          testID="schedule-start"
        />
        {multiDay ? (
          <ScheduleDateCard
            label={endLabel}
            iso={endIso}
            error={endError}
            onPress={() => setPicker('end')}
            testID="schedule-end"
          />
        ) : null}
      </View>

      {days ? (
        <ScheduleConnector
          label={`${days} ${t(days === 1 ? 'day' : 'days')} · ${t(days === 1 ? 'schedSameDay' : 'multiDay')}`}
        />
      ) : null}

      {onChangeTime ? (
        <View style={styles.timeBlock}>
          <ScheduleCard
            icon={Clock}
            label={t('startTime')}
            value={time ? formatMinutesToTime(time.getHours() * 60 + time.getMinutes()) : defaultTimeLabel}
            muted={!time}
            onPress={() => setPicker('time')}
            testID="schedule-time"
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.timeChips}
          >
            {QUICK_TIME_SLOTS.map((slot) => (
              <ScheduleChip
                key={slot}
                label={slot}
                selected={isTimeSlotSelected(slot, time)}
                onPress={() => onChangeTime(timeSlotToDate(slot))}
              />
            ))}
            <ScheduleChip label={t('schedCustomTime')} selected={customTime} onPress={() => setPicker('time')} />
          </ScrollView>
        </View>
      ) : null}

      {picker ? (
        <DateTimePicker
          key={picker}
          value={pickerValue}
          mode={picker === 'time' ? 'time' : 'date'}
          display="default"
          minimumDate={
            picker === 'time' ? undefined : isoToPickerDate((picker === 'end' && startIso) || getTodayIST())
          }
          onChange={onPicked}
        />
      ) : null}
    </View>
  );
};

const CARD_RADIUS = theme.radii.lg;

const styles = StyleSheet.create({
  grow: { flex: 1, paddingHorizontal: theme.spacing.xs },
  chip: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.sm + 4,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.radii.md,
    borderWidth: 1,
  },
  chipFill: { borderRadius: theme.radii.md - 1 },
  chipText: { ...theme.typography.label, ...theme.tabularNums, textAlign: 'center' },
  chipSub: { ...theme.typography.micro, ...theme.tabularNums, textAlign: 'center' },
  quickRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.sm + 4 },
  cardRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  cardWrap: { flex: 1, minWidth: 0 },
  card: {
    minHeight: 92,
    padding: theme.spacing.sm + 4,
    borderRadius: CARD_RADIUS,
    borderWidth: 1,
  },
  cardFill: { borderRadius: CARD_RADIUS - 1 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.xs },
  cardLabel: { ...theme.typography.small, flex: 1 },
  eyebrow: { ...theme.typography.micro },
  cardValue: { ...theme.typography.subheading, ...theme.tabularNums, fontWeight: '700' },
  error: { ...theme.typography.small, marginTop: theme.spacing.xs },
  connector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
  },
  line: { flex: 1, height: 2, borderRadius: 1 },
  connectorPill: {
    flexShrink: 1,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.sm + 4,
    paddingVertical: theme.spacing.xs,
  },
  connectorText: { ...theme.typography.small, ...theme.tabularNums, fontWeight: '700', textAlign: 'center' },
  timeBlock: { marginTop: theme.spacing.sm + 4 },
  timeChips: { gap: theme.spacing.sm, paddingTop: theme.spacing.sm, paddingRight: theme.spacing.sm },
});
