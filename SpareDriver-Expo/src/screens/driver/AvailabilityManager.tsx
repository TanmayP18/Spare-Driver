import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, StyleSheet, FlatList, Pressable, RefreshControl, ActivityIndicator, Switch } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import {
  CalendarClock,
  CalendarDays,
  CalendarCheck2,
  Car,
  Ban,
  Clock,
  ChevronRight,
  Trash,
  CirclePlus,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { AvailabilityService, findFullDayBlocks } from '../../services/availabilityService';
import { ScheduleBlock } from '../../types';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { appAlert } from '../../utils/appDialog';
import { getTripDurationDays, isoToPickerDate, pickerDateToIso } from '../../utils/schedulePickerUtils';
import { blockToInterval, formatIsoToDisplay, formatMinutesToTime, sortBlocksAscending } from '../../utils/scheduleUtils';
import { createSubmitLock } from '../../utils/submitGuard';
import { IST_OFFSET_MS, getTodayIST } from '../../utils/tripDateGateUtils';
import { EmptyState, LoadFailedState } from '../../components/EmptyState';
import { ScreenHero } from '../../components/ScreenHero';

const FULL_DAY = { startTime: '00:00', endTime: '23:59' };
const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes();
const formatTime = (d: Date) => formatMinutesToTime(minutesOf(d), true);
const clock = (hour: number) => new Date(2000, 0, 1, hour, 0);

const formatDateRange = (startIso: string, endIso: string) =>
  startIso === endIso ? formatIsoToDisplay(startIso) : `${formatIsoToDisplay(startIso)} - ${formatIsoToDisplay(endIso)}`;

type BlockFilter = 'ALL' | 'BOOKED' | 'UNAVAILABLE';

export const AvailabilityManager = ({ navigation }: any) => {
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(createSubmitLock()).current;
  const [filter, setFilter] = useState<BlockFilter>('ALL');

  const [loadFailed, setLoadFailed] = useState(false);
  const deleteLock = useRef(createSubmitLock()).current;

  // Calendar days in India, so a phone set to another time zone blocks the right day.
  const todayIso = getTodayIST();
  const [startDate, setStartDate] = useState(todayIso);
  const [endDate, setEndDate] = useState(todayIso);
  const [allDay, setAllDay] = useState(true);
  const [showDate, setShowDate] = useState(false);
  const [showEndDate, setShowEndDate] = useState(false);
  const [start, setStart] = useState<Date>(() => clock(9));
  const [showStart, setShowStart] = useState(false);
  const [end, setEnd] = useState<Date>(() => clock(18));
  const [showEnd, setShowEnd] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const loadBlocks = useCallback(async () => {
    const uid = getAuth().currentUser?.uid;
    try {
      if (uid) {
        const data = await AvailabilityService.getDriverBlocks(uid, { throwOnError: true });
        setBlocks(sortBlocksAscending(data));
        setLoadFailed(false);
      }
    } catch (e) {
      console.warn('Calendar not loaded:', e);
      setLoadFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBlocks();
    const unsubscribe = navigation.addListener('focus', () => {
      loadBlocks();
    });
    return unsubscribe;
  }, [navigation, loadBlocks]);

  const onRefresh = () => {
    setRefreshing(true);
    loadBlocks();
  };

  const showSaveError = () => appAlert(t('error'), t('dhAvailabilityFailed'), undefined, { variant: 'danger' });

  const openAddSheet = () => {
    setStartDate(todayIso);
    setEndDate(todayIso);
    setAllDay(true);
    setShowModal(true);
  };

  const nowIst = new Date(Date.now() + IST_OFFSET_MS);
  const slotError =
    allDay || startDate < endDate
      ? null
      : minutesOf(end) <= minutesOf(start)
        ? t('s2CalEndFirst')
        : startDate === todayIso && minutesOf(end) <= nowIst.getUTCHours() * 60 + nowIst.getUTCMinutes()
          ? t('s2CalPast')
          : null;

  const handleAdd = async () => {
    const uid = getAuth().currentUser?.uid;
    if (!uid || saving || slotError) return;

    if (!saveLock.acquire()) return;
    setSaving(true);
    try {
      await AvailabilityService.addBlock({
        driverId: uid,
        type: 'UNAVAILABLE',
        date: startDate,
        startDate,
        endDate,
        ...(allDay ? FULL_DAY : { startTime: formatTime(start), endTime: formatTime(end) }),
        reason: t('personalWorkReason')
      });
      setShowModal(false);
      loadBlocks();
    } catch {
      showSaveError();
    } finally {
      saveLock.release();
      setSaving(false);
    }
  };

  const confirmDelete = (block: ScheduleBlock) => {
    const { startDate: from, endDate: to } = blockToInterval(block);
    appAlert(
      t('s2CalDeleteTitle'),
      t('s2CalDeleteBody', { date: formatDateRange(from, to) }),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('s2CalOpenAgain'), onPress: () => handleDelete(block.id) },
      ],
      { variant: 'confirm' },
    );
  };

  const handleDelete = async (id: string) => {
    if (!deleteLock.acquire()) return;
    try {
      await AvailabilityService.deleteBlock(id);
      loadBlocks();
    } catch {
      showSaveError();
    } finally {
      deleteLock.release();
    }
  };

  // Days already behind us are history, not something to manage.
  const upcoming = blocks.filter((b) => blockToInterval(b).endDate >= todayIso);
  const visibleBlocks = filter === 'ALL' ? upcoming : upcoming.filter(b => b.type === filter);
  const isOffToday = findFullDayBlocks(blocks, todayIso).length > 0;
  const overlapsTrip = upcoming.some((b) => {
    const interval = blockToInterval(b);
    return b.type === 'BOOKED' && interval.startDate <= endDate && interval.endDate >= startDate;
  });

  const filterOptions: { key: BlockFilter; label: string }[] = [
    { key: 'ALL', label: t('d6b_filterAll') },
    { key: 'BOOKED', label: t('d6b_filterBooked') },
    { key: 'UNAVAILABLE', label: t('d6b_filterUnavailable') },
  ];

  const renderPickerRow = (icon: any, label: string, value: string, onPress: () => void) => {
    const Icon = icon;
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.pickerBtn,
          { backgroundColor: colors.surfaceSunken, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
        ]}
      >
        <Icon size={18} color={colors.textSecondary} />
        <View style={styles.pickerTextWrap}>
          <Text style={[theme.typography.small, { color: colors.textSecondary }]}>{label}</Text>
          <Text style={[theme.typography.subheading, theme.tabularNums, { color: colors.textOnSurface }]}>
            {value}
          </Text>
        </View>
        <ChevronRight size={18} color={colors.textMuted} />
      </Pressable>
    );
  };

  const listHeader = (
    <View>
      {/* MASTER STATUS CARD */}
      <ScreenHero
        icon={CalendarCheck2}
        title={t('d6b_availabilityStatusTitle')}
        subtitle={t('s2CalHeroSub')}
        testID="calendar-hero"
      >
        <View style={styles.statusRow}>
          <View
            style={[styles.statusPill, { backgroundColor: isOffToday ? colors.warningSoft : colors.successSoft }]}
            testID="calendar-today-status"
          >
            <View style={[styles.statusDot, { backgroundColor: isOffToday ? colors.warning : colors.success }]} />
            <Text
              style={[theme.typography.label, { color: isOffToday ? colors.warningSoftText : colors.successSoftText }]}
            >
              {t(isOffToday ? 's2CalTodayOff' : 's2CalTodayOpen')}
            </Text>
          </View>
          <Text style={[theme.typography.small, theme.tabularNums, { color: colors.textOnHeroMuted }]}>
            {t('d6b_blockedSlotsCount', { count: upcoming.length })}
          </Text>
        </View>
      </ScreenHero>
      <PrimaryButton
        title={t('markUnavailable')}
        onPress={openAddSheet}
        icon={CirclePlus}
        fullWidth
        style={styles.addBtn}
        testID="calendar-add"
      />

      {/* FILTER PILLS */}
      <View style={styles.pillRow}>
        {filterOptions.map(opt => {
          const selected = filter === opt.key;
          return (
            <Pressable
              key={opt.key}
              onPress={() => setFilter(opt.key)}
              hitSlop={theme.hitSlop}
              style={[
                styles.pill,
                { backgroundColor: selected ? colors.primary : colors.surfaceSunken },
              ]}
            >
              <Text
                style={[
                  theme.typography.label,
                  { color: selected ? colors.textOnPrimary : colors.textOnSurface },
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[theme.typography.heading, styles.sectionTitle, { color: colors.textPrimary }]}>
        {t('d6b_upcomingBlocks')}
      </Text>
    </View>
  );

  const renderItem = ({ item }: { item: ScheduleBlock }) => {
    const isBooked = item.type === 'BOOKED';
    const interval = blockToInterval(item);
    const isAllDay = item.startTime === FULL_DAY.startTime && item.endTime === FULL_DAY.endTime;
    const card = (
      <AppCard variant="outlined" padding="md" style={styles.card}>
        <View style={styles.row}>
          <IconBadge icon={isBooked ? Car : Ban} tone={isBooked ? 'primary' : 'danger'} size="md" />
          <View style={styles.blockInfo}>
            <Text
              style={[
                theme.typography.micro,
                styles.typeText,
                { color: isBooked ? colors.primarySoftText : colors.dangerSoftText },
              ]}
            >
              {isBooked ? t('bookedTripBadge') : t('unavailableBlockBadge')}
            </Text>
            <Text style={[theme.typography.subheading, { color: colors.textPrimary }]}>
              {formatDateRange(interval.startDate, interval.endDate)}
            </Text>
            <View style={styles.timeRow}>
              <Clock size={13} color={colors.textSecondary} />
              <Text style={[theme.typography.small, theme.tabularNums, styles.timeText, { color: colors.textSecondary }]}>
                {isAllDay ? t('s2CalAllDay') : `${item.startTime} - ${item.endTime}`}
              </Text>
            </View>
            {item.reason && item.type === 'UNAVAILABLE' ? (
              <Text style={[theme.typography.small, styles.noteText, { color: colors.textSecondary }]}>
                {t('notePrefix')} {item.reason}
              </Text>
            ) : null}
          </View>
          {item.type === 'UNAVAILABLE' ? (
            <Pressable
              onPress={() => confirmDelete(item)}
              accessibilityRole="button"
              testID={`block-delete-${item.id}`}
              accessibilityLabel={t('deleteBlock')}
              hitSlop={theme.hitSlop}
              style={[styles.deleteBtn, { backgroundColor: colors.dangerSoft }]}
            >
              <Trash size={18} color={colors.dangerSoftText} />
            </Pressable>
          ) : (
            <View style={styles.viewTrip}>
              <Text style={[theme.typography.label, { color: colors.primary }]}>{t('viewTrip')}</Text>
              <ChevronRight size={16} color={colors.primary} />
            </View>
          )}
        </View>
      </AppCard>
    );

    if (isBooked && item.bookingId) {
      return (
        <Pressable
          onPress={() => navigation.navigate('DriverBookingDetails', { bookingId: item.bookingId })}
          style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
        >
          {card}
        </Pressable>
      );
    }
    return card;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {loading && blocks.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[theme.typography.bodyMd, styles.loadingText, { color: colors.textSecondary }]}>
            {t('loading')}
          </Text>
        </View>
      ) : loadFailed && blocks.length === 0 ? (
        <View style={styles.center}>
          <LoadFailedState onRetry={onRefresh} />
        </View>
      ) : (
        <FlatList
          data={visibleBlocks}
          keyExtractor={item => item.id}
          ListHeaderComponent={listHeader}
          contentContainerStyle={[
            styles.list,
            {
              paddingTop: theme.spacing.md,
              paddingBottom: insets.bottom + theme.spacing.xl,
            },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          renderItem={renderItem}
          ListEmptyComponent={
            <EmptyState
              icon={CalendarDays}
              tone="success"
              title={t('availableByDefaultTitle')}
              body={t('availableByDefaultDesc')}
              actionLabel={t('markUnavailable')}
              actionIcon={CirclePlus}
              actionVariant="outline"
              onAction={openAddSheet}
              testID="calendar-empty"
            />
          }
        />
      )}

      <BottomSheetModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        title={t('setUnavailableSlot')}
      >
        {renderPickerRow(CalendarDays, t('s2CalFrom'), formatIsoToDisplay(startDate), () => setShowDate(true))}
        {showDate && (
          <DateTimePicker
            value={isoToPickerDate(startDate)}
            mode="date"
            minimumDate={isoToPickerDate(todayIso)}
            onChange={(_e, d) => {
              setShowDate(false);
              if (!d) return;
              const iso = pickerDateToIso(d);
              setStartDate(iso);
              if (iso > endDate) setEndDate(iso);
            }}
          />
        )}

        {renderPickerRow(CalendarDays, t('s2CalTo'), formatIsoToDisplay(endDate), () => setShowEndDate(true))}
        {showEndDate && (
          <DateTimePicker
            value={isoToPickerDate(endDate)}
            mode="date"
            minimumDate={isoToPickerDate(startDate)}
            onChange={(_e, d) => {
              setShowEndDate(false);
              if (d) setEndDate(pickerDateToIso(d));
            }}
          />
        )}

        <View style={styles.allDayRow}>
          <Text style={[theme.typography.subheading, styles.allDayLabel, { color: colors.textPrimary }]}>
            {t('s2CalAllDay')}
          </Text>
          <Switch
            value={allDay}
            onValueChange={setAllDay}
            trackColor={{ false: colors.borderStrong, true: colors.success }}
            thumbColor={colors.textOnHero}
            accessibilityLabel={t('s2CalAllDay')}
            testID="calendar-all-day"
          />
        </View>

        {allDay ? null : <>
        {renderPickerRow(CalendarClock, t('slotStartTime'), formatTime(start), () => setShowStart(true))}
        {showStart && (
          <DateTimePicker
            value={start}
            mode="time"
            is24Hour={false}
            onChange={(e, d) => { setShowStart(false); if (d) setStart(d); }}
          />
        )}

        {renderPickerRow(Clock, t('endTime'), formatTime(end), () => setShowEnd(true))}
        {showEnd && (
          <DateTimePicker
            value={end}
            mode="time"
            is24Hour={false}
            onChange={(e, d) => { setShowEnd(false); if (d) setEnd(d); }}
          />
        )}
        </>}

        {startDate < endDate ? (
          <Text style={[theme.typography.small, theme.tabularNums, styles.sheetNote, { color: colors.textSecondary }]}>
            {t('s2CalDays', { count: getTripDurationDays(startDate, endDate) })}
          </Text>
        ) : null}
        {overlapsTrip ? (
          <Text style={[theme.typography.small, styles.sheetNote, { color: colors.warningSoftText }]}>
            {t('s2CalTripNote')}
          </Text>
        ) : null}
        {slotError ? (
          <Text style={[theme.typography.small, styles.sheetNote, { color: colors.danger }]} testID="calendar-slot-error">
            {slotError}
          </Text>
        ) : null}

        <View style={styles.modalActions}>
          <PrimaryButton
            title={t('cancel')}
            onPress={() => setShowModal(false)}
            variant="secondary"
            style={styles.modalBtn}
          />
          <PrimaryButton
            title={t('saveBlock')}
            onPress={handleAdd}
            disabled={saving || Boolean(slotError)}
            loading={saving}
            style={styles.modalBtn}
            testID="calendar-save"
          />
        </View>
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: theme.spacing.sm },
  list: { paddingHorizontal: theme.spacing.md },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.sm, marginTop: theme.spacing.md },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: theme.spacing.xs },
  addBtn: { marginBottom: theme.spacing.md },
  allDayRow: { flexDirection: 'row', alignItems: 'center', minHeight: theme.minTouch, marginBottom: theme.spacing.sm },
  allDayLabel: { flex: 1 },
  sheetNote: { marginBottom: theme.spacing.sm },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  pill: {
    minHeight: 36,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: { marginBottom: theme.spacing.sm },
  card: { marginBottom: theme.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center' },
  blockInfo: { flex: 1, marginHorizontal: theme.spacing.sm },
  typeText: { textTransform: 'uppercase', marginBottom: theme.spacing.xxs },
  timeRow: { flexDirection: 'row', alignItems: 'center', marginTop: theme.spacing.xxs },
  timeText: { marginLeft: theme.spacing.xs },
  noteText: { marginTop: theme.spacing.xxs },
  deleteBtn: {
    width: 40,
    height: 40,
    borderRadius: theme.radii.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewTrip: { flexDirection: 'row', alignItems: 'center' },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
  },
  pickerTextWrap: { flex: 1, marginLeft: theme.spacing.sm },
  modalActions: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md },
  modalBtn: { flex: 1 },
});
