import React from 'react';
import { View, FlatList, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bell,
  BellRing,
  Car,
  CreditCard,
  ShieldAlert,
  CheckCircle2,
  CheckCheck,
  MessageSquare,
  XCircle,
  ChevronRight,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { NotificationService } from '../../services/notificationService';
import { Notification } from '../../types';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatNotification, getNotificationActionHint } from '../../utils/notificationLocalization';
import { EmptyState, LoadFailedState } from '../../components/EmptyState';
import { ScreenHero } from '../../components/ScreenHero';
import { formatIstDateTime } from '../../utils/istFormat';

/** Pushed stack screen (no tab bar below): small breathing room only. */
const BOTTOM_CLEARANCE = theme.spacing.lg;

type Tone = 'primary' | 'accent' | 'success' | 'danger' | 'warning' | 'info' | 'neutral';

const getCategory = (type: string = ''): { icon: any; tone: Tone } => {
  const tp = type.toLowerCase();
  if (tp.includes('chat') || tp.includes('message')) {
    return { icon: MessageSquare, tone: 'info' };
  }
  if (tp.includes('cancel') || tp.includes('reject') || tp.includes('declin')) {
    return { icon: XCircle, tone: 'danger' };
  }
  if (tp.includes('verif') || tp.includes('report') || tp.includes('safety') || tp.includes('alert')) {
    return { icon: ShieldAlert, tone: 'warning' };
  }
  if (tp.includes('pay') || tp.includes('deposit') || tp.includes('refund') || tp.includes('price') || tp.includes('escrow')) {
    return { icon: CreditCard, tone: 'info' };
  }
  if (tp.includes('complete') || tp.includes('accept') || tp.includes('confirm')) {
    return { icon: CheckCircle2, tone: 'success' };
  }
  if (tp.includes('booking') || tp.includes('trip') || tp.includes('driver') || tp.includes('request')) {
    return { icon: Car, tone: 'primary' };
  }
  return { icon: Bell, tone: 'neutral' };
};

// Stored titles/bodies may carry raw OS emojis (✅ 🚗 ⚠️ 💬) and arrow glyphs; the
// category IconBadge already conveys that meaning, so strip them at display time.
const EMOJI_RE = /(?:[←-⇿⌀-➿⬀-⯿\u{1F000}-\u{1FAFF}]|️|‍)/gu;
const stripEmojis = (s: string | null | undefined): string =>
  (s || '').replace(EMOJI_RE, '').replace(/\s{2,}/g, ' ').trim();

export const DriverNotifications = ({ navigation }: any) => {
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
      appAlert(stripEmojis(title), stripEmojis(message), undefined, { variant: 'info' });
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
        contentContainerStyle={[
          styles.list,
          notifications.length === 0 && styles.listEmpty,
          { paddingBottom: insets.bottom + BOTTOM_CLEARANCE },
        ]}
        renderItem={({ item }) => {
          const formatted = formatNotification(item, t);
          const title = stripEmojis(formatted.title);
          const message = stripEmojis(formatted.message);
          const actionHint = stripEmojis(getNotificationActionHint(item, t, 'driver'));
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
                  {message ? (
                    <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
                  ) : null}
                  <Text style={[styles.time, { color: colors.textSecondary }]}>{formatIstDateTime(item.createdAt)}</Text>
                  {actionHint ? (
                    <View style={styles.hintRow}>
                      <Text style={[styles.hint, { color: colors.primary }]}>
                        {actionHint}
                      </Text>
                      <ChevronRight size={16} color={colors.primary} strokeWidth={2.25} />
                    </View>
                  ) : null}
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
              actionLabel={t('s2SeeRequests')}
              onAction={() => navigation.navigate('DriverMainTabs', { screen: 'Requests' })}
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
  titleRow: { flexDirection: 'row', alignItems: 'flex-start' },
  cardTitle: { ...theme.typography.label, flex: 1, marginRight: theme.spacing.sm },
  cardTitleUnread: { ...theme.typography.subheading, flex: 1, marginRight: theme.spacing.sm },
  time: { ...theme.typography.small, marginTop: theme.spacing.xs },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: theme.spacing.xs,
    marginTop: theme.spacing.xs,
    flexShrink: 0,
  },
  message: { ...theme.typography.bodyMd, marginTop: theme.spacing.xxs },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.sm,
    gap: theme.spacing.xxs,
  },
  hint: { ...theme.typography.small, fontWeight: '600', flexShrink: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
