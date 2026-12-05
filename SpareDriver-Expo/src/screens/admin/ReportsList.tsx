import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { Report } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { StatusBadge } from '../../components/StatusBadge';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const ReportsList = ({ navigation }: any) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const loadReports = async () => {
    try {
      const data = await AdminService.getReports();
      setReports(data);
    } catch (e) {
      console.warn('Error loading reports:', e);
    }
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', async () => {
      setLoading(true);
      await loadReports();
      setLoading(false);
    });
    loadReports().finally(() => setLoading(false));
    return unsub;
  }, [navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReports();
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
        data={reports}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => navigation.navigate('ReportDetails', { reportId: item.id })}
            activeOpacity={0.8}
          >
            <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.row}>
                <Text style={[styles.category, { color: colors.textPrimary }]}>
                  {item.category.replace('_', ' ').toUpperCase()}
                </Text>
                <StatusBadge status={item.status as any} />
              </View>
              <Text style={[styles.users, { color: colors.textSecondary }]}>
                {t('reporterLabel')} <Text style={{ color: colors.textPrimary, fontWeight: '500' }}>{item.reporterName}</Text>
              </Text>
              <Text style={[styles.users, { color: colors.textSecondary }]}>
                {t('reportedUserLabel')} <Text style={{ color: colors.textPrimary, fontWeight: '500' }}>{item.reportedUserName}</Text>
              </Text>
              <Text style={[styles.date, { color: colors.textSecondary }]}>{item.date}</Text>
            </BaseCard>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <BaseCard style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={styles.emptyIcon}>🚩</Text>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{t('noReportsFound')}</Text>
            <Text style={[styles.empty, { color: colors.textSecondary }]}>
              {t('noReportsSubmittedDesc')}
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
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center' },
  category: { fontSize: 14, fontWeight: 'bold' },
  users: { fontSize: 13, marginBottom: 2 },
  date: { fontSize: 11, marginTop: 6 },
  emptyCard: { borderWidth: 1, padding: theme.spacing.xl, alignItems: 'center', marginTop: 40 },
  emptyIcon: { fontSize: 36, marginBottom: 8 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 4 },
  empty: { textAlign: 'center', fontSize: 13, lineHeight: 18 },
});
