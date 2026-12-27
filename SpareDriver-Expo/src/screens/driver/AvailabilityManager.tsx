import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, StyleSheet, FlatList, Pressable, RefreshControl, ActivityIndicator } from 'react-native';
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
import { AvailabilityService } from '../../services/availabilityService';
import { ScheduleBlock } from '../../types';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { appAlert } from '../../utils/appDialog';
import { pickerDateToIso } from '../../utils/schedulePickerUtils';
import { formatIsoToDisplay, formatMinutesToTime, sortBlocksAscending } from '../../utils/scheduleUtils';
import { createSubmitLock } from '../../utils/submitGuard';

const formatTime = (d: Date) => formatMinutesToTime(d.getHours() * 60 + d.getMinutes(), true);

type BlockFilter = 'ALL' | 'BOOKED' | 'UNAVAILABLE';

export const AvailabilityManager = ({ navigation }: any) => {
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(createSubmitLock()).current;
  const [filter, setFilter] = useState<BlockFilter>('ALL');

  const [date, setDate] = useState<Date>(new Date());
  const [showDate, setShowDate] = useState(false);
  const [start, setStart] = useState<Date>(new Date());
  const [showStart, setShowStart] = useState(false);
  const [end, setEnd] = useState<Date>(new Date(Date.now() + 14400000));
  const [showEnd, setShowEnd] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const loadBlocks = useCallback(async () => {
    const uid = getAuth().currentUser?.uid;
    try {
      if (uid) {
        const data = await AvailabilityService.getDriverBlocks(uid);
        setBlocks(sortBlocksAscending(data));
      }
    } catch (e) {
      console.warn('Calendar not loaded:', e);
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

  const handleAdd = async () => {
    const uid = getAuth().currentUser?.uid;
    if (!uid || saving) return;

    if (!saveLock.acquire()) return;
    setSaving(true);
    try {
      await AvailabilityService.addBlock({
        driverId: uid,
        type: 'UNAVAILABLE',
        date: pickerDateToIso(date),
        startTime: formatTime(start),
        endTime: formatTime(end),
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

  const handleDelete = async (id: string) => {
    try {
      await AvailabilityService.deleteBlock(id);
      loadBlocks();
    } catch {
      showSaveError();
    }
  };

  const visibleBlocks = filter === 'ALL' ? blocks : blocks.filter(b => b.type === filter);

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
      <AppCard variant="elevated" padding="lg" style={styles.statusCard}>
        <View style={styles.statusRow}>
          <IconBadge icon={CalendarCheck2} tone="success" size="md" />
          <View style={styles.statusTextWrap}>
            <Text style={[theme.typography.subheading, { color: colors.textPrimary }]}>
              {t('d6b_availabilityStatusTitle')}
            </Text>
            <Text style={[theme.typography.small, theme.tabularNums, { color: colors.textSecondary }]}>
              {t('d6b_blockedSlotsCount', { count: blocks.length })}
            </Text>
          </View>
        </View>
        <View style={[styles.statusPill, { backgroundColor: colors.successSoft }]}>
          <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
          <Text style={[theme.typography.label, { color: colors.successSoftText }]}>
            {t('d6b_statusOpen')}
          </Text>
        </View>
        <Text style={[theme.typography.bodyMd, styles.statusDesc, { color: colors.textSecondary }]}>
          {t('availableByDefaultDesc')}
        </Text>
        <PrimaryButton
          title={t('markUnavailable')}
          onPress={() => setShowModal(true)}
          icon={CirclePlus}
          fullWidth
        />
      </AppCard>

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
              {formatIsoToDisplay(item.date)}
            </Text>
            <View style={styles.timeRow}>
              <Clock size={13} color={colors.textSecondary} />
              <Text style={[theme.typography.small, theme.tabularNums, styles.timeText, { color: colors.textSecondary }]}>
                {item.startTime} - {item.endTime}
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
              onPress={() => handleDelete(item.id)}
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
            <AppCard variant="tinted" padding="lg" style={styles.emptyCard}>
              <IconBadge icon={CalendarDays} tone="success" size="lg" />
              <Text style={[theme.typography.heading, styles.emptyTitle, { color: colors.textPrimary }]}>
                {t('availableByDefaultTitle')}
              </Text>
              <Text style={[theme.typography.bodyMd, styles.emptyText, { color: colors.textSecondary }]}>
                {t('availableByDefaultDesc')}
              </Text>
            </AppCard>
          }
        />
      )}

      <BottomSheetModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        title={t('setUnavailableSlot')}
      >
        {renderPickerRow(CalendarDays, t('date'), formatIsoToDisplay(pickerDateToIso(date)), () => setShowDate(true))}
        {showDate && (
          <DateTimePicker
            value={date}
            mode="date"
            minimumDate={new Date()}
            onChange={(e, d) => { setShowDate(false); if (d) setDate(d); }}
          />
        )}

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
            disabled={saving}
            style={styles.modalBtn}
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
  statusCard: { marginBottom: theme.spacing.md },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  statusTextWrap: { flex: 1, marginLeft: theme.spacing.sm },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: theme.spacing.xs },
  statusDesc: { marginTop: theme.spacing.sm, marginBottom: theme.spacing.md },
  pillRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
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
  emptyCard: { alignItems: 'center', marginTop: theme.spacing.sm },
  emptyTitle: { marginTop: theme.spacing.md, marginBottom: theme.spacing.xs },
  emptyText: { textAlign: 'center' },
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
