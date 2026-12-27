import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, RefreshControl, Pressable } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ShieldCheck, ChevronRight, Clock } from 'lucide-react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { UserSummary } from '../../types';
import { AppCard } from '../../components/AppCard';
import { Avatar } from '../../components/Avatar';
import { resolveTone } from '../../components/IconBadge';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { EmptyState, LoadFailedState } from '../../components/EmptyState';
import { ScreenHero } from '../../components/ScreenHero';
import { formatIstDate } from '../../utils/istFormat';

type QueueFilter = 'all' | 'photo_ready' | 'photo_missing';

const hasPhoto = (item: UserSummary): boolean => {
  const url = (item as any).photoUrl;
  return typeof url === 'string' && url.trim().length > 0 && url !== 'null' && url !== 'undefined';
};

export const VerificationQueue = ({ navigation }: any) => {
  const [queue, setQueue] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<QueueFilter>('all');

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const loadQueue = async () => {
    try {
      const data = await AdminService.getPendingVerifications({ throwOnError: true });
      setQueue(data);
      setFailed(false);
    } catch (e) {
      console.warn('Error loading pending verifications:', e);
      setFailed(true);
    }
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', async () => {
      await loadQueue();
    });
    loadQueue().finally(() => setLoading(false));
    return unsub;
  }, [navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadQueue();
    setRefreshing(false);
  };

  const filtered = useMemo(() => {
    if (filter === 'photo_ready') return queue.filter(hasPhoto);
    if (filter === 'photo_missing') return queue.filter(item => !hasPhoto(item));
    return queue;
  }, [queue, filter]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  if (failed && queue.length === 0) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <LoadFailedState onRetry={onRefresh} />
      </View>
    );
  }

  const filters: { key: QueueFilter; label: string }[] = [
    { key: 'all', label: t('d6b_filterAll') },
    { key: 'photo_ready', label: t('a7_filterPhotoReady') },
    { key: 'photo_missing', label: t('a7_filterPhotoMissing') },
  ];

  const pendingTone = resolveTone(colors, 'warning', false);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.filterRow}>
        {filters.map(f => {
          const active = f.key === filter;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              hitSlop={theme.hitSlop}
              style={[styles.pill, { backgroundColor: active ? colors.primary : colors.surfaceSunken }]}
            >
              <Text
                style={[styles.pillText, { color: active ? colors.textOnPrimary : colors.textOnSurface }]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: 96 + insets.bottom }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
        ListHeaderComponent={
          <ScreenHero icon={ShieldCheck} title={t('ahDriverQueue')} subtitle={t('s2QueueSub')} testID="verification-queue-hero" />
        }
        renderItem={({ item }) => (
          <AppCard
            variant="elevated"
            style={styles.card}
            onPress={() => navigation.navigate('VerificationDetails', { userId: item.id })}
            accessibilityLabel={`${t('titleReviewDriver')} ${item.name}`}
          >
            <View style={styles.row}>
              <Avatar name={item.name} photoUrl={(item as any).photoUrl} size={48} />
              <View style={styles.info}>
                <Text style={[styles.name, { color: colors.textPrimary }]}>
                  {item.name}
                </Text>
                <View style={[styles.statusPill, { backgroundColor: pendingTone.bg }]}>
                  <Clock size={12} color={pendingTone.fg} />
                  <Text style={[styles.statusText, { color: pendingTone.fg }]}>
                    {t('pendingVerification')}
                  </Text>
                </View>
                <Text style={[styles.date, { color: colors.textSecondary }]}>
                  {(item as any).verificationSubmittedAt
                    ? t('submittedPrefix', { date: formatIstDate((item as any).verificationSubmittedAt) })
                    : t('commercialDriverApp')}
                </Text>
              </View>
              <View style={styles.reviewCol}>
                <Text style={[styles.reviewText, { color: colors.primary }]}>
                  {t('titleReviewDriver')}
                </Text>
                <ChevronRight size={18} color={colors.primary} />
              </View>
            </View>
          </AppCard>
        )}
        ListEmptyComponent={
          queue.length > 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title={t('s2FilterEmpty')}
              actionLabel={t('s2FilterShowAll')}
              actionVariant="outline"
              onAction={() => setFilter('all')}
              testID="verification-filter-empty"
            />
          ) : (
            <EmptyState
              icon={ShieldCheck}
              tone="success"
              title={t('s2CaughtUp')}
              body={t('s2CaughtUpBody')}
              testID="verification-queue-empty"
            />
          )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: 12, fontSize: 14 },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
  },
  pill: {
    paddingHorizontal: theme.spacing.md,
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: theme.radii.pill,
    flexShrink: 1,
  },
  pillText: { fontSize: 13, fontWeight: '700' },
  list: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  info: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700' },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    marginTop: theme.spacing.xs,
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  date: { fontSize: 12, marginTop: theme.spacing.xs },
  reviewCol: { flexDirection: 'row', alignItems: 'center', flexShrink: 0, gap: theme.spacing.xxs },
  reviewText: { fontSize: 13, fontWeight: '700' },
});
