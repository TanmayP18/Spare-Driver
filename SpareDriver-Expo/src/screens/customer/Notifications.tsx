import React from 'react';
import { View, FlatList, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, BellOff, Car, CreditCard, ShieldAlert, CheckCircle2, CheckCheck } from 'lucide-react-native';
import { theme } from '../../theme';
import { NotificationService } from '../../services/notificationService';
import { Notification } from '../../types';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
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

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const fetchNotifs = async () => {
    const uid = getAuth().currentUser?.uid;
    try {
      if (uid) {
        const data = await NotificationService.getUserNotifications(uid);
        setNotifications(data);
      }
    } catch (e) {
      console.warn('Notifications not loaded:', e);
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

  const hasUnread = notifications.some((n) => !n.read);

  return (
    <View style={[styles.container, { backgroundColor: colors.background, }]}>
      {hasUnread && (
      <View style={styles.headerRow}>
          <Pressable
            onPress={handleMarkAll}
            hitSlop={theme.hitSlop}
            accessibilityRole="button"
            accessibilityLabel={t('markAllAsRead')}
            style={({ pressed }) => [
              styles.markAllBtn,
              { backgroundColor: colors.primarySoft, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <CheckCheck size={16} color={colors.primarySoftText} strokeWidth={2.25} />
            <Text style={[styles.markAll, { color: colors.primarySoftText }]}>{t('markAllAsRead')}</Text>
          </Pressable>
      </View>
      )}
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + BOTTOM_CLEARANCE }]}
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
                      {new Date(item.createdAt).toLocaleDateString()}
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
          <View style={styles.emptyWrap}>
            <IconBadge icon={BellOff} tone="neutral" size="lg" />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{t('noNotifications')}</Text>
            <Text style={[styles.emptyHint, { color: colors.textSecondary }]}>
              {t('c5b_emptyNotificationsHint')}
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.pill,
  },
  markAll: { ...theme.typography.label },
  list: { paddingHorizontal: theme.spacing.md },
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
  emptyWrap: { alignItems: 'center', paddingTop: theme.spacing.xxl, paddingHorizontal: theme.spacing.lg },
  emptyTitle: { ...theme.typography.subheading, marginTop: theme.spacing.md, textAlign: 'center' },
  emptyHint: { ...theme.typography.bodyMd, marginTop: theme.spacing.xs, textAlign: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
