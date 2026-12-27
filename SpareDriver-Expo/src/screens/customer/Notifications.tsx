import React from 'react';
import { View, FlatList, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, BellRing, Car, CreditCard, ShieldAlert, CheckCircle2, CheckCheck } from 'lucide-react-native';
import { theme } from '../../theme';
import { NotificationService } from '../../services/notificationService';
import { Notification } from '../../types';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { EmptyState, LoadFailedState } from '../../components/EmptyState';
import { ScreenHero } from '../../components/ScreenHero';
import { formatIstDateTime } from '../../utils/istFormat';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatNotification, getNotificationActionHint } from '../../utils/notificationLocalization';

/** Pushed stack screen (no tab bar below): small breathing room only. */
const BOTTOM_CLEARANCE = theme.spacing.lg;

type Tone = 'primary' | 'accent' | 'success' | 'danger' | 'warning' | 'info' | 'neutral';

const getCategory = (type: string = ''): { icon: any; tone: Tone } => {
  const tp = type.toLowerCase();
  if (tp.includes('verif') || tp.includes('report') || tp.includes('safety') || tp.includes('alert')) {
    return { icon: ShieldAlert, tone: 'warning' };
  }
  if (tp.includes('pay') || tp.includes('deposit') || tp.includes('refund') || tp.includes('price') || tp.includes('escrow')) {
    return { icon: CreditCard, tone: 'info' };
  }
  if (tp.includes('complete') || tp.includes('accept') || tp.includes('confirm')) {
    return { icon: CheckCircle2, tone: 'success' };
  }
  if (tp.includes('booking') || tp.includes('trip') || tp.includes('driver') || tp.includes('cancel')) {
    return { icon: Car, tone: 'primary' };
  }
  return { icon: Bell, tone: 'neutral' };
};

export const Notifications = ({ navigation }: any) => {
  const [notifications, setNotifications] = React.useState<Notification[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadFailed, setLoadFailed] = React.useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const fetchNotifs = async () => {
    const uid = getAuth().currentUser?.uid;
    try {
      if (uid) {
        const data = await NotificationService.getUserNotifications(uid, { throwOnError: true });
        setNotifications(data);
        setLoadFailed(false);
      }
    } catch (e) {
      console.warn('Notifications not loaded:', e);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    const unsub = navigation.addListener('focus', fetchNotifs);
    fetchNotifs();
    return unsub;
  }, [navigation]);

  const handleMarkAll = async () => {
    const uid = getAuth().currentUser?.uid;
    if (!uid) return;
    await NotificationService.markAllAsRead(uid).catch((e) => console.warn('Notifications not marked read:', e));
    fetchNotifs();
  };

  const handlePress = (notif: Notification) => {
    if (!notif.read) {
      // Never waited for: with no network the write hangs, and the tap must still open the trip.
      setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n)));
      NotificationService.markAsRead(notif.id);
    }

    // Functional Notification Navigation
    const targetBookingId = notif.bookingId || notif.relatedBookingId;
    if (targetBookingId) {
      const autoOpenChat = notif.type === 'chat_message' || notif.type === 'price_proposal';
      navigation.navigate('BookingDetails', {
        bookingId: targetBookingId,
        autoOpenChat,
      });
    } else if (notif.type === 'verification') {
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

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          notifications.length > 0 ? (
            <ScreenHero
              icon={unreadCount > 0 ? BellRing : CheckCheck}
              title={unreadCount > 0 ? t('s1NotifUnread', { count: unreadCount }) : t('s1NotifCaughtUp')}
              subtitle={t('c5b_emptyNotificationsHint')}
            >
              {unreadCount > 0 ? (
                <Pressable
                  onPress={handleMarkAll}
                  hitSlop={theme.hitSlop}
                  accessibilityRole="button"
                  accessibilityLabel={t('markAllAsRead')}
                  style={({ pressed }) => [
                    styles.markAllBtn,
                    {
                      backgroundColor: colors.gradientChip,
                      borderColor: colors.gradientChipBorder,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <CheckCheck size={16} color={colors.textOnHero} strokeWidth={2.25} />
                  <Text style={[styles.markAll, { color: colors.textOnHero }]}>{t('markAllAsRead')}</Text>
                </Pressable>
              ) : null}
            </ScreenHero>
          ) : null
        }
        contentContainerStyle={[styles.list, notifications.length === 0 && styles.listEmpty, { paddingBottom: insets.bottom + BOTTOM_CLEARANCE }]}
        renderItem={({ item }) => {
          const { title, message } = formatNotification(item, t);
          const actionHint = getNotificationActionHint(item, t, 'customer');
          const { icon, tone } = getCategory(item.type);

          return (
            <AppCard
              variant={item.read ? 'elevated' : 'tinted'}
              padding="md"
              onPress={() => handlePress(item)}
              style={styles.card}
              accessibilityLabel={`${title}. ${message}`}
            >
              <View style={styles.itemRow}>
                <IconBadge icon={icon} tone={tone} size="md" />
                <View style={styles.itemBody}>
                  <View style={styles.titleRow}>
                    <Text
                      style={[
                        item.read ? styles.cardTitle : styles.cardTitleUnread,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {title}
                    </Text>
                    {!item.read && <View style={[styles.dot, { backgroundColor: colors.accent }]} />}
                  </View>
                  <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
                  <View style={styles.metaRow}>
                    <Text style={[styles.time, { color: colors.textSecondary }]}>
                      {formatIstDateTime(item.createdAt)}
                    </Text>
                    {actionHint ? (
                      <Text style={[styles.tapToView, { color: colors.primary }]}>{actionHint}</Text>
                    ) : null}
                  </View>
                </View>
              </View>
            </AppCard>
          );
        }}
        ListEmptyComponent={
          loadFailed ? (
            <LoadFailedState onRetry={fetchNotifs} />
          ) : (
            <EmptyState
              icon={BellRing}
              title={t('noNotifications')}
              body={t('c5b_emptyNotificationsHint')}
              actionLabel={t('findADriver')}
              onAction={() => navigation.navigate('TripRequirements')}
              testID="notifications-empty"
            />
          )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
    marginTop: theme.spacing.md,
  },
  markAll: { ...theme.typography.label },
  list: { padding: theme.spacing.md },
  listEmpty: { flexGrow: 1, justifyContent: 'center' },
  card: { marginBottom: theme.spacing.sm },
  itemRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md },
  itemBody: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  cardTitle: { ...theme.typography.label, flex: 1 },
  cardTitleUnread: { ...theme.typography.subheading, flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  message: { ...theme.typography.bodyMd, marginTop: theme.spacing.xxs },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  time: { ...theme.typography.small },
  tapToView: { ...theme.typography.small, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
