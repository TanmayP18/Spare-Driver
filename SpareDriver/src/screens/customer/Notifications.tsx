import React from 'react';
import { View, FlatList, StyleSheet, Text, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { NotificationService } from '../../services/notificationService';
import { NotificationPayload } from '../../types';
import { BaseCard } from '../../components/BaseCard';

export const Notifications = () => {
  const [notifications, setNotifications] = React.useState<NotificationPayload[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchNotifs = async () => {
      const data = await NotificationService.getCustomerNotifications();
      setNotifications(data);
      setLoading(false);
    };
    fetchNotifs();
  }, []);

  if (loading) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary} /></View>;

  return (
    <View style={styles.container}>
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <BaseCard style={[styles.card, !item.read && styles.unread]}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
          </BaseCard>
        )}
        ListEmptyComponent={
          <View style={styles.empty}><Text style={styles.emptyText}>No new notifications.</Text></View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  list: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: { padding: theme.spacing.md, marginBottom: theme.spacing.sm },
  unread: { borderLeftWidth: 4, borderLeftColor: theme.colors.primary },
  title: { fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: 4 },
  body: { color: theme.colors.textSecondary, fontSize: 12 },
  empty: { padding: theme.spacing.xl, alignItems: 'center' },
  emptyText: { color: theme.colors.textSecondary }
});
