import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, Pressable, ActivityIndicator, RefreshControl } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Car, User, Users, ShieldCheck } from 'lucide-react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { UserSummary } from '../../types';
import { AppCard } from '../../components/AppCard';
import { Avatar } from '../../components/Avatar';
import { IconBadge } from '../../components/IconBadge';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AdminPill } from './adminBadges';

export const UserManagement = ({ navigation }: any) => {
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const loadUsers = async () => {
    try {
      const data = await AdminService.getUsers();
      setUsers(data);
    } catch (e) {
      console.warn('Error loading users:', e);
    }
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', async () => {
      setLoading(true);
      await loadUsers();
      setLoading(false);
    });
    loadUsers().finally(() => setLoading(false));
    return unsub;
  }, [navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadUsers();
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
        data={users}
        keyExtractor={item => item.id}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: Math.max(insets.bottom, theme.spacing.md) + theme.spacing.lg },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListEmptyComponent={
          <AppCard variant="outlined" style={styles.empty}>
            <IconBadge icon={Users} tone="neutral" size="lg" />
          </AppCard>
        }
        renderItem={({ item }) => {
          const isDriver = item.role === 'driver';
          const isActive = item.status === 'active';
          return (
            <Pressable
              onPress={() => navigation.navigate('UserDetails', { userId: item.id })}
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <AppCard variant="elevated" style={styles.card}>
                <View style={styles.row}>
                  <Avatar name={item.name} size={40} />
                  <View style={styles.main}>
                    <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <View style={styles.pillRow}>
                      <AdminPill
                        label={item.role.replace('_', ' ').toUpperCase()}
                        tone={isDriver ? 'success' : 'info'}
                      />
                      <AdminPill
                        label={isActive ? t('a7_active') : t('a7_suspended')}
                        tone={isActive ? 'success' : 'danger'}
                      />
                    </View>
                  </View>
                  <ChevronRight size={18} color={colors.textSecondary} />
                </View>
                {isDriver && (
                  <View style={[styles.metaRow, { borderTopColor: colors.borderSubtle }]}>
                    <ShieldCheck size={14} color={colors.textSecondary} />
                    <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>
                      {t('verificationPrefix')}
                    </Text>
                    <Text style={[styles.metaValue, { color: colors.textPrimary }]}>
                      {(item.verificationStatus || 'unverified').toUpperCase()}
                    </Text>
                  </View>
                )}
                {!isDriver && (
                  <View style={[styles.metaRow, { borderTopColor: colors.borderSubtle }]}>
                    {item.role === 'customer' ? (
                      <User size={14} color={colors.textSecondary} />
                    ) : (
                      <Car size={14} color={colors.textSecondary} />
                    )}
                    <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>
                      {t('statusPrefix')}
                    </Text>
                    <Text style={[styles.metaValue, { color: isActive ? colors.success : colors.danger }]}>
                      {item.status.toUpperCase()}
                    </Text>
                  </View>
                )}
              </AppCard>
            </Pressable>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: theme.spacing.sm, fontSize: 14 },
  list: { padding: theme.spacing.md },
  pressed: { opacity: 0.85 },
  card: { marginBottom: theme.spacing.sm, padding: theme.spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  main: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs, marginTop: theme.spacing.xs },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metaLabel: { flex: 1, fontSize: 13 },
  metaValue: { flexShrink: 0, fontSize: 13, fontWeight: '600' },
  empty: { alignItems: 'center', padding: theme.spacing.xl },
});
