import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { theme } from '../../theme';
import { AvailabilityService } from '../../services/availabilityService';
import { ScheduleBlock } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { getAuth } from '@react-native-firebase/auth';

const formatDate = (d: Date) => d.toISOString().split('T')[0]; // YYYY-MM-DD
const formatTime = (d: Date) => d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }); // HH:mm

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
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Schedule</Text>
        <PrimaryButton title="Mark Unavailable" onPress={() => setShowModal(true)} style={styles.addBtn} textStyle={styles.addText} />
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
            <BaseCard style={[styles.card, item.type === 'BOOKED' ? styles.cardBooked : styles.cardUnavailable]}>
              <View style={styles.row}>
                <View>
                  <View style={styles.typeBadgeContainer}>
                    <View style={[styles.typeBadge, { backgroundColor: item.type === 'BOOKED' ? theme.colors.primary : theme.colors.danger }]} />
                    <Text style={styles.typeText}>{item.type}</Text>
                  </View>
                  <Text style={styles.dateText}>{item.date}</Text>
                  <Text style={styles.timeText}>{item.startTime} - {item.endTime}</Text>
                </View>
                {item.type === 'UNAVAILABLE' ? (
                  <TouchableOpacity onPress={() => handleDelete(item.id)} style={{ padding: 8, backgroundColor: '#FEE2E2', borderRadius: 4 }}>
                    <Text style={styles.deleteText}>Delete Block</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.bookedDetails}>View Trip &gt;</Text>
                )}
              </View>
            </BaseCard>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>You are Available by Default</Text>
            <Text style={styles.empty}>Your calendar is clear. You will appear in customer searches. Add a block when you need to be away.</Text>
          </View>
        }
      />

      <Modal visible={showModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Mark Unavailable</Text>
            
            <Text style={styles.label}>Date</Text>
            <TouchableOpacity style={styles.input} onPress={() => setShowDate(true)}><Text>{formatDate(date)}</Text></TouchableOpacity>
            {showDate && <DateTimePicker value={date} mode="date" onChange={(e, d) => { setShowDate(false); if(d) setDate(d); }} />}

            <Text style={styles.label}>Start Time</Text>
            <TouchableOpacity style={styles.input} onPress={() => setShowStart(true)}><Text>{formatTime(start)}</Text></TouchableOpacity>
            {showStart && <DateTimePicker value={start} mode="time" onChange={(e, d) => { setShowStart(false); if(d) setStart(d); }} />}

            <Text style={styles.label}>End Time</Text>
            <TouchableOpacity style={styles.input} onPress={() => setShowEnd(true)}><Text>{formatTime(end)}</Text></TouchableOpacity>
            {showEnd && <DateTimePicker value={end} mode="time" onChange={(e, d) => { setShowEnd(false); if(d) setEnd(d); }} />}

            <View style={styles.modalActions}>
              <PrimaryButton title="Cancel" onPress={() => setShowModal(false)} style={styles.cancelBtn} textStyle={styles.cancelText} />
              <PrimaryButton title="Save Block" onPress={handleAdd} style={styles.saveBtn} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: theme.spacing.md, alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', color: theme.colors.textPrimary },
  addBtn: { paddingVertical: 8, paddingHorizontal: 12, backgroundColor: theme.colors.danger },
  addText: { fontSize: 14, fontWeight: 'bold' },
  list: { paddingHorizontal: theme.spacing.md },
  card: { marginBottom: theme.spacing.md, borderLeftWidth: 4 },
  cardBooked: { borderLeftColor: theme.colors.primary },
  cardUnavailable: { borderLeftColor: theme.colors.danger },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeBadgeContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  typeBadge: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  typeText: { fontSize: 12, fontWeight: 'bold', color: theme.colors.textSecondary, letterSpacing: 0.5 },
  dateText: { fontWeight: 'bold', fontSize: 16, color: theme.colors.textPrimary },
  timeText: { color: theme.colors.textSecondary, marginTop: 4 },
  deleteText: { color: theme.colors.danger, fontWeight: 'bold' },
  bookedDetails: { color: theme.colors.primary, fontSize: 12, fontWeight: '600' },
  emptyContainer: { alignItems: 'center', marginTop: 60, paddingHorizontal: 30 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: theme.colors.success, marginBottom: 8 },
  empty: { textAlign: 'center', color: theme.colors.textSecondary, lineHeight: 22 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: theme.colors.surface, padding: theme.spacing.lg, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: theme.spacing.md, color: theme.colors.danger },
  label: { marginTop: theme.spacing.sm, color: theme.colors.textSecondary, fontWeight: '500' },
  input: { borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md, borderRadius: 8, marginTop: 4 },
  modalActions: { flexDirection: 'row', marginTop: theme.spacing.xl, justifyContent: 'space-between' },
  cancelBtn: { flex: 1, marginRight: 8, backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.colors.border },
  cancelText: { color: theme.colors.textSecondary },
  saveBtn: { flex: 2, backgroundColor: theme.colors.danger }
});
