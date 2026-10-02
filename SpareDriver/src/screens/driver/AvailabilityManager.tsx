import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { theme } from '../../theme';
import { AvailabilityService } from '../../services/availabilityService';
import { AvailabilitySlot } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { DriverService } from '../../services/driverService';

const formatDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const formatTime = (d: Date) => d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

export const AvailabilityManager = () => {
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [date, setDate] = useState<Date>(new Date());
  const [showDate, setShowDate] = useState(false);
  const [start, setStart] = useState<Date>(new Date());
  const [showStart, setShowStart] = useState(false);
  const [end, setEnd] = useState<Date>(new Date(Date.now() + 14400000));
  const [showEnd, setShowEnd] = useState(false);
  
  const loadSlots = async () => {
    setLoading(true);
    const profile = (await DriverService.getAvailableDrivers('',''))[0];
    if (profile) {
      const data = await AvailabilityService.getDriverAvailability(profile.id);
      setSlots(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadSlots();
  }, []);

  const handleAdd = async () => {
    const profile = (await DriverService.getAvailableDrivers('',''))[0];
    await AvailabilityService.addSlot({
      driverId: profile.id,
      date: formatDate(date),
      startTime: formatTime(start),
      endTime: formatTime(end)
    });
    setShowModal(false);
    loadSlots();
  };

  const handleDelete = async (id: string) => {
    await AvailabilityService.deleteSlot(id);
    loadSlots();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Schedule</Text>
        <PrimaryButton title="+ Add Slot" onPress={() => setShowModal(true)} style={styles.addBtn} textStyle={styles.addText} />
      </View>

      <FlatList
        data={slots}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <BaseCard style={styles.card}>
            <View style={styles.row}>
              <View>
                <Text style={styles.dateText}>{item.date}</Text>
                <Text style={styles.timeText}>{item.startTime} - {item.endTime}</Text>
              </View>
              <TouchableOpacity onPress={() => handleDelete(item.id)}><Text style={styles.deleteText}>Delete</Text></TouchableOpacity>
            </View>
          </BaseCard>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No availability slots. You are currently unavailable.</Text>}
      />

      <Modal visible={showModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Availability Slot</Text>
            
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
              <PrimaryButton title="Save Slot" onPress={handleAdd} style={styles.saveBtn} />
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
  addBtn: { paddingVertical: 6, paddingHorizontal: 12 },
  addText: { fontSize: 12 },
  list: { paddingHorizontal: theme.spacing.md },
  card: { marginBottom: theme.spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateText: { fontWeight: 'bold', fontSize: 16, color: theme.colors.textPrimary },
  timeText: { color: theme.colors.textSecondary, marginTop: 4 },
  deleteText: { color: theme.colors.danger, fontWeight: 'bold' },
  empty: { textAlign: 'center', marginTop: 40, color: theme.colors.textSecondary },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: theme.colors.surface, padding: theme.spacing.lg, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: theme.spacing.md },
  label: { marginTop: theme.spacing.sm, color: theme.colors.textSecondary, fontWeight: '500' },
  input: { borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md, borderRadius: 8, marginTop: 4 },
  modalActions: { flexDirection: 'row', marginTop: theme.spacing.xl, justifyContent: 'space-between' },
  cancelBtn: { flex: 1, marginRight: 8, backgroundColor: 'transparent' },
  cancelText: { color: theme.colors.textSecondary },
  saveBtn: { flex: 2 }
});
