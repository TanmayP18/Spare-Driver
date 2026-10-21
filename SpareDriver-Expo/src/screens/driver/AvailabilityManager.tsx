import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { theme } from '../../theme';
import { AvailabilityService } from '../../services/availabilityService';
import { ScheduleBlock } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

const formatDate = (d: Date) => d.toISOString().split('T')[0];
const formatTime = (d: Date) => d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

export const AvailabilityManager = ({ navigation }: any) => {
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  
  const [date, setDate] = useState<Date>(new Date());
  const [showDate, setShowDate] = useState(false);
  const [start, setStart] = useState<Date>(new Date());
  const [showStart, setShowStart] = useState(false);
  const [end, setEnd] = useState<Date>(new Date(Date.now() + 14400000));
  const [showEnd, setShowEnd] = useState(false);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const loadBlocks = async () => {
    setLoading(true);
    const uid = getAuth().currentUser?.uid;
    if (uid) {
      const data = await AvailabilityService.getDriverBlocks(uid);
      setBlocks(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadBlocks();
  }, []);

  const handleAdd = async () => {
    const uid = getAuth().currentUser?.uid;
    if (!uid) return;
    
    await AvailabilityService.addBlock({
      driverId: uid,
      type: 'UNAVAILABLE',
      date: formatDate(date),
      startTime: formatTime(start),
      endTime: formatTime(end),
      reason: 'Personal work'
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

      <FlatList
        data={blocks}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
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
                <View>
                  <View style={styles.typeBadgeContainer}>
                    <View style={[styles.typeBadge, { backgroundColor: item.type === 'BOOKED' ? colors.primary : colors.danger }]} />
                    <Text style={[styles.typeText, { color: colors.textSecondary }]}>{item.type}</Text>
                  </View>
                  <Text style={[styles.dateText, { color: colors.textPrimary }]}>{item.date}</Text>
                  <Text style={[styles.timeText, { color: colors.textSecondary }]}>{item.startTime} - {item.endTime}</Text>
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

      <Modal visible={showModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.danger }]}>{t('markUnavailable')}</Text>
            
            <Text style={[styles.label, { color: colors.textSecondary }]}>{t('date')}</Text>
            <TouchableOpacity
              style={[styles.input, { borderColor: colors.border, backgroundColor: isDark ? colors.surfaceVariant : '#FFFFFF' }]}
              onPress={() => setShowDate(true)}
            >
              <Text style={{ color: colors.inputText }}>{formatDate(date)}</Text>
            </TouchableOpacity>
            {showDate && <DateTimePicker value={date} mode="date" onChange={(e, d) => { setShowDate(false); if(d) setDate(d); }} />}

            <Text style={[styles.label, { color: colors.textSecondary }]}>{t('startTime')}</Text>
            <TouchableOpacity
              style={[styles.input, { borderColor: colors.border, backgroundColor: isDark ? colors.surfaceVariant : '#FFFFFF' }]}
              onPress={() => setShowStart(true)}
            >
              <Text style={{ color: colors.inputText }}>{formatTime(start)}</Text>
            </TouchableOpacity>
            {showStart && <DateTimePicker value={start} mode="time" onChange={(e, d) => { setShowStart(false); if(d) setStart(d); }} />}

            <Text style={[styles.label, { color: colors.textSecondary }]}>{t('estimatedReturnTime')}</Text>
            <TouchableOpacity
              style={[styles.input, { borderColor: colors.border, backgroundColor: isDark ? colors.surfaceVariant : '#FFFFFF' }]}
              onPress={() => setShowEnd(true)}
            >
              <Text style={{ color: colors.inputText }}>{formatTime(end)}</Text>
            </TouchableOpacity>
            {showEnd && <DateTimePicker value={end} mode="time" onChange={(e, d) => { setShowEnd(false); if(d) setEnd(d); }} />}

            <View style={styles.modalActions}>
              <PrimaryButton
                title={t('cancel')}
                onPress={() => setShowModal(false)}
                style={[styles.cancelBtn, { borderColor: colors.border }]}
                textStyle={{ color: colors.textSecondary }}
              />
              <PrimaryButton
                title={t('saveBlock')}
                onPress={handleAdd}
                style={[styles.saveBtn, { backgroundColor: colors.danger }]}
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
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: theme.spacing.md, alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold' },
  addBtn: { paddingVertical: 8, paddingHorizontal: 12 },
  addText: { fontSize: 13, fontWeight: 'bold' },
  list: { paddingHorizontal: theme.spacing.md },
  card: { marginBottom: theme.spacing.md, borderLeftWidth: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeBadgeContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  typeBadge: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  typeText: { fontSize: 12, fontWeight: 'bold', letterSpacing: 0.5 },
  dateText: { fontWeight: 'bold', fontSize: 16 },
  timeText: { marginTop: 4 },
  deleteText: { fontWeight: 'bold', fontSize: 12 },
  bookedDetails: { fontSize: 12, fontWeight: '600' },
  emptyContainer: { alignItems: 'center', marginTop: 60, paddingHorizontal: 30 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
  empty: { textAlign: 'center', lineHeight: 22 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { padding: theme.spacing.lg, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: theme.spacing.md },
  label: { marginTop: theme.spacing.sm, fontWeight: '500' },
  input: { borderWidth: 1, padding: theme.spacing.md, borderRadius: 8, marginTop: 4 },
  modalActions: { flexDirection: 'row', marginTop: theme.spacing.xl, justifyContent: 'space-between' },
  cancelBtn: { flex: 1, marginRight: 8, backgroundColor: 'transparent', borderWidth: 1 },
  saveBtn: { flex: 2 },
});