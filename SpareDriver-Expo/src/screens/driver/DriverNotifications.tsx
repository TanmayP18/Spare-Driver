import React from 'react';
import { View, FlatList, StyleSheet, Text, ActivityIndicator, TouchableOpacity } from 'react-native';
import { appAlert } from '../../utils/appDialog';
import { theme } from '../../theme';
import { NotificationService } from '../../services/notificationService';
import { Notification } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatNotification, getNotificationActionHint } from '../../utils/notificationLocalization';

export const DriverNotifications = ({ navigation }: any) => {
  const [notifications, setNotifications] = React.useState<Notification[]>([]);
  const [loading, setLoading] = React.useState(true);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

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

    // Functional Notification Navigation for Driver
    const targetBookingId = notif.bookingId || notif.relatedBookingId;
    if (notif.type === 'new_booking' && targetBookingId) {
      navigation.navigate('RequestDetails', { requestId: targetBookingId });
    } else if (notif.type === 'verification') {
      navigation.navigate('VerificationUI');
    } else if (targetBookingId) {
      const autoOpenChat = notif.type === 'chat_message' || notif.type === 'price_proposal';
      navigation.navigate('DriverBookingDetails', {
        bookingId: targetBookingId,
        autoOpenChat,
      });
    } else {
      const { title, message } = formatNotification(notif, t);
      appAlert(title, message, undefined, { variant: 'info' });
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.headerRow, { borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('notifications')}</Text>
        <TouchableOpacity onPress={handleMarkAll}>
          <Text style={[styles.markAll, { color: colors.primary }]}>{t('markAllAsRead')}</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const { title, message } = formatNotification(item, t);
          const actionHint = getNotificationActionHint(item, t, 'driver');

          return (
            <TouchableOpacity onPress={() => handlePress(item)} activeOpacity={0.8}>
              <BaseCard
                style={[
                  styles.card,
                  !item.read && [
                    styles.unread,
                    {
                      borderLeftColor: colors.primary,
                      backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF',
                    },
                  ],
                ]}
              >
                <View style={styles.row}>
                  <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{title}</Text>
                  <Text style={[styles.time, { color: colors.textSecondary }]}>
                    {new Date(item.createdAt).toLocaleDateString()}
                  </Text>
                </View>
                <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
                {actionHint ? (
                  <Text style={[styles.tapToView, { color: colors.primary }]}>
                    {actionHint}
                  </Text>
                ) : null}
              </BaseCard>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: colors.textSecondary }]}>{t('noNotifications')}</Text>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', padding: theme.spacing.md, alignItems: 'center' },
  title: { fontSize: 22, fontWeight: 'bold' },
  markAll: { fontWeight: '600', fontSize: 13 },
  list: { paddingHorizontal: theme.spacing.md, paddingBottom: 20 },
  card: { marginBottom: theme.spacing.sm, padding: theme.spacing.md },
  unread: { borderLeftWidth: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: theme.spacing.xs },
  cardTitle: { fontSize: 15, fontWeight: 'bold' },
  time: { fontSize: 11 },
  message: { marginTop: 4, lineHeight: 18, fontSize: 13 },
  tapToView: { marginTop: 8, fontSize: 12, fontWeight: '600' },
  empty: { textAlign: 'center', marginTop: 40, fontSize: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});
