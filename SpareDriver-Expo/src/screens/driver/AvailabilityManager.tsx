import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, RefreshControl, ActivityIndicator } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { theme } from '../../theme';
import { AvailabilityService } from '../../services/availabilityService';
import { ScheduleBlock } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatIsoToDisplay, sortBlocksAscending } from '../../utils/scheduleUtils';

const formatDate = (d: Date) => d.toISOString().split('T')[0];
const formatTime = (d: Date) => d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

export const AvailabilityManager = ({ navigation }: any) => {
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  
  const [date, setDate] = useState<Date>(new Date());
  const [showDate, setShowDate] = useState(false);
  const [start, setStart] = useState<Date>(new Date());
  const [showStart, setShowStart] = useState(false);
  const [end, setEnd] = useState<Date>(new Date(Date.now() + 14400000));
  const [showEnd, setShowEnd] = useState(false);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const loadBlocks = useCallback(async () => {
    const uid = getAuth().currentUser?.uid;
    if (uid) {
      const data = await AvailabilityService.getDriverBlocks(uid);
      setBlocks(sortBlocksAscending(data));
    }
    setLoading(false);
    setRefreshing(false);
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

  const handleAdd = async () => {
    const uid = getAuth().currentUser?.uid;
    if (!uid) return;
    
    await AvailabilityService.addBlock({
      driverId: uid,
      type: 'UNAVAILABLE',
      date: formatDate(date),
      startTime: formatTime(start),
      endTime: formatTime(end),
      reason: t('personalWorkReason')
    });
    setShowModal(false);
    loadBlocks();
  };

  const handleDelete = async (id: string) => {
    await AvailabilityService.deleteBlock(id);
    loadBlocks();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('mySchedule')}</Text>
        <PrimaryButton
          title={t('markUnavailable')}
          onPress={() => setShowModal(true)}
          style={[styles.addBtn, { backgroundColor: colors.danger }]}
          textStyle={styles.addText}
        />
      </View>

      {loading && blocks.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ marginTop: 8, color: colors.textSecondary }}>{t('loading')}</Text>
        </View>
      ) : (
        <FlatList
          data={blocks}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
          }
          renderItem={({ item }) => (
            <TouchableOpacity 
              activeOpacity={item.type === 'BOOKED' ? 0.8 : 1}
              onPress={() => {
                if (item.type === 'BOOKED' && item.bookingId) {
                  navigation.navigate('DriverBookingDetails', { bookingId: item.bookingId });
                }
              }}
            >
              <BaseCard style={[styles.card, item.type === 'BOOKED' ? { borderLeftColor: colors.primary } : { borderLeftColor: colors.danger }]}>
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.typeBadgeContainer}>
                      <View style={[styles.typeBadge, { backgroundColor: item.type === 'BOOKED' ? colors.primary : colors.danger }]} />
                      <Text style={[styles.typeText, { color: item.type === 'BOOKED' ? colors.primary : colors.danger }]}>
                        {item.type === 'BOOKED' ? t('bookedTripBadge') : t('unavailableBlockBadge')}
                      </Text>
                    </View>
                    <Text style={[styles.dateText, { color: colors.textPrimary }]}>
                      {formatIsoToDisplay(item.date)}
                    </Text>
                    <Text style={[styles.timeText, { color: colors.textSecondary }]}>
                      {item.startTime} - {item.endTime}
                    </Text>
                    {item.reason && item.type === 'UNAVAILABLE' ? (
                      <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                        {t('notePrefix')} {item.reason}
                      </Text>
                    ) : null}
                  </View>
                  {item.type === 'UNAVAILABLE' ? (
                    <TouchableOpacity
                      onPress={() => handleDelete(item.id)}
                      style={{ padding: 8, backgroundColor: isDark ? colors.surfaceVariant : '#FEE2E2', borderRadius: 4 }}
                    >
                      <Text style={[styles.deleteText, { color: colors.danger }]}>{t('deleteBlock')}</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={[styles.bookedDetails, { color: colors.primary }]}>{t('viewTrip')} &gt;</Text>
                  )}
                </View>
              </BaseCard>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyTitle, { color: colors.success }]}>{t('availableByDefaultTitle')}</Text>
              <Text style={[styles.empty, { color: colors.textSecondary }]}>{t('availableByDefaultDesc')}</Text>
            </View>
          }
        />
      )}

      <Modal visible={showModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>{t('setUnavailableSlot')}</Text>
            
            <TouchableOpacity onPress={() => setShowDate(true)} style={[styles.pickerBtn, { backgroundColor: isDark ? colors.surfaceVariant : '#F1F5F9', borderColor: colors.border }]}>
              <Text style={[styles.pickerBtnText, { color: colors.textPrimary }]}>{t('date')}: {formatIsoToDisplay(formatDate(date))}</Text>
            </TouchableOpacity>
            {showDate && (
              <DateTimePicker
                value={date}
                mode="date"
                minimumDate={new Date()}
                onChange={(e, d) => { setShowDate(false); if (d) setDate(d); }}
              />
            )}

            <TouchableOpacity onPress={() => setShowStart(true)} style={[styles.pickerBtn, { backgroundColor: isDark ? colors.surfaceVariant : '#F1F5F9', borderColor: colors.border }]}>
              <Text style={[styles.pickerBtnText, { color: colors.textPrimary }]}>{t('slotStartTime')}: {formatTime(start)}</Text>
            </TouchableOpacity>
            {showStart && (
              <DateTimePicker
                value={start}
                mode="time"
                is24Hour={false}
                onChange={(e, d) => { setShowStart(false); if (d) setStart(d); }}
              />
            )}

            <TouchableOpacity onPress={() => setShowEnd(true)} style={[styles.pickerBtn, { backgroundColor: isDark ? colors.surfaceVariant : '#F1F5F9', borderColor: colors.border }]}>
              <Text style={[styles.pickerBtnText, { color: colors.textPrimary }]}>{t('endTime')}: {formatTime(end)}</Text>
            </TouchableOpacity>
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
                style={[styles.modalBtn, { backgroundColor: colors.surfaceVariant }]}
                textStyle={{ color: colors.textPrimary }}
              />
              <PrimaryButton 
                title={t('saveBlock')} 
                onPress={handleAdd} 
                style={[styles.modalBtn, { backgroundColor: colors.danger }]}
                textStyle={styles.addText}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
  },
  title: { fontSize: 20, fontWeight: 'bold' },
  addBtn: { paddingVertical: 8, paddingHorizontal: 12 },
  addText: { color: '#FFFFFF', fontWeight: 'bold' },
  list: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.sm, borderLeftWidth: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeBadgeContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  typeBadge: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  typeText: { fontSize: 12, fontWeight: 'bold' },
  dateText: { fontSize: 16, fontWeight: 'bold' },
  timeText: { fontSize: 14, marginTop: 2 },
  bookedDetails: { fontSize: 12, fontWeight: 'bold' },
  deleteText: { fontSize: 12, fontWeight: 'bold' },
  emptyContainer: { alignItems: 'center', marginTop: 40, padding: theme.spacing.lg },
  emptyTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  empty: { textAlign: 'center' },
  modalOverlay: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)', padding: theme.spacing.lg },
  modalContent: { borderRadius: 12, padding: theme.spacing.lg },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: theme.spacing.md, textAlign: 'center' },
  pickerBtn: { padding: theme.spacing.md, borderRadius: 8, marginBottom: theme.spacing.md, borderWidth: 1 },
  pickerBtnText: { fontSize: 14, fontWeight: '500' },
  modalActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: theme.spacing.md },
  modalBtn: { flex: 0.48, paddingVertical: 10 },
});
