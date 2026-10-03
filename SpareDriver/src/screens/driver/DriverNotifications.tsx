import React from 'react';
import { View, FlatList, StyleSheet, Text, ActivityIndicator, TouchableOpacity } from 'react-native';
import { theme } from '../../theme';
import { NotificationService } from '../../services/notificationService';
import { Notification } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { getAuth } from '@react-native-firebase/auth';

export const DriverNotifications = ({ navigation }: any) => {
  const [notifications, setNotifications] = React.useState<Notification[]>([]);
  const [loading, setLoading] = React.useState(true);

  const fetchNotifs = async () => {
    const uid = getAuth().currentUser?.uid;
    if (uid) {
      const data = await NotificationService.getUserNotifications(uid);
      setNotifications(data);
    }
    setLoading(false);
  };

  React.useEffect(() => {
    const unsub = navigation.addListener('focus', fetchNotifs);
    fetchNotifs();
    return unsub;
  }, [navigation]);

  const handleMarkAll = async () => {
    const uid = getAuth().currentUser?.uid;
    if (uid) {
      await NotificationService.markAllAsRead(uid);
      fetchNotifs();
    }
  };

  const handlePress = async (notif: Notification) => {
    if (!notif.read) {
      await NotificationService.markAsRead(notif.id);
      fetchNotifs();
    }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary} /></View>;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Notifications</Text>
        <TouchableOpacity onPress={handleMarkAll}>
          <Text style={styles.markAll}>Mark all as read</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => handlePress(item)}>
            <BaseCard style={[styles.card, !item.read && styles.unread]}>
              <View style={styles.row}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.time}>{new Date(item.createdAt).toLocaleDateString()}</Text>
              </View>
              <Text style={styles.message}>{item.message}</Text>
            </BaseCard>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No notifications.</Text>}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', padding: theme.spacing.md, alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', color: theme.colors.textPrimary },
  markAll: { color: theme.colors.primary, fontWeight: '600' },
  list: { paddingHorizontal: theme.spacing.md, paddingBottom: 20 },
  card: { marginBottom: theme.spacing.sm, padding: theme.spacing.md },
  unread: { borderLeftWidth: 4, borderLeftColor: theme.colors.primary, backgroundColor: '#EFF6FF' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: theme.spacing.xs },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: theme.colors.textPrimary },
  time: { fontSize: 12, color: theme.colors.textSecondary },
  message: { color: theme.colors.textSecondary, marginTop: 4, lineHeight: 20 },
  empty: { textAlign: 'center', marginTop: 40, color: theme.colors.textSecondary },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});
