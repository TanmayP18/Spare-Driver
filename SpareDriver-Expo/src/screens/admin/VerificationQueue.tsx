import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { UserSummary } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Avatar } from '../../components/Avatar';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const VerificationQueue = ({ navigation }: any) => {
  const [queue, setQueue] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const loadQueue = async () => {
    try {
      const data = await AdminService.getPendingVerifications();
      setQueue(data);
    } catch (e) {
      console.warn('Error loading pending verifications:', e);
    }
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', async () => {
      setLoading(true);
      await loadQueue();
      setLoading(false);
    });
    loadQueue().finally(() => setLoading(false));
    return unsub;
  }, [navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadQueue();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={queue}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.row}>
              <Avatar
                name={item.name}
                photoUrl={(item as any).photoUrl}
                size={48}
                style={{ marginRight: 12 }}
              />
              <View style={{ flex: 1, marginRight: 12 }}>
                <Text style={[styles.name, { color: colors.textPrimary }]}>{item.name}</Text>
                <Text style={styles.status}>{t('pendingVerification')}</Text>
                <Text style={[styles.date, { color: colors.textSecondary }]}>
                  {(item as any).verificationSubmittedAt
                    ? t('submittedPrefix', { date: new Date((item as any).verificationSubmittedAt).toLocaleDateString() })
                    : t('commercialDriverApp')}
                </Text>
              </View>
              <PrimaryButton
                title={t('titleReviewDriver')}
                onPress={() => navigation.navigate('VerificationDetails', { userId: item.id })}
                style={styles.btn}
                textStyle={styles.btnText}
              />
            </View>
          </BaseCard>
        )}
        ListEmptyComponent={
          <BaseCard style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={styles.emptyIcon}>🛡️</Text>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{t('queueClearTitle')}</Text>
            <Text style={[styles.empty, { color: colors.textSecondary }]}>
              {t('queueClearDesc')}
            </Text>
          </BaseCard>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: 12, fontSize: 14 },
  list: { padding: theme.spacing.md },
  card: { borderWidth: 1, marginBottom: theme.spacing.md, padding: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: 'bold' },
  status: { color: '#D97706', fontSize: 12, marginTop: 4, fontWeight: 'bold' },
  date: { fontSize: 12, marginTop: 2 },
  btn: { paddingVertical: 8, paddingHorizontal: 14 },
  btnText: { fontSize: 12, fontWeight: 'bold' },
  emptyCard: { borderWidth: 1, padding: theme.spacing.xl, alignItems: 'center', marginTop: 40 },
  emptyIcon: { fontSize: 36, marginBottom: 8 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 4 },
  empty: { textAlign: 'center', fontSize: 13, lineHeight: 18 },
});
