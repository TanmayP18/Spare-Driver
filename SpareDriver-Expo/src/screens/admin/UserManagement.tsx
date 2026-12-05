import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { UserSummary } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const UserManagement = ({ navigation }: any) => {
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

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
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => navigation.navigate('UserDetails', { userId: item.id })}
            activeOpacity={0.8}
          >
            <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.row}>
                <Text style={[styles.name, { color: colors.textPrimary }]}>{item.name}</Text>
                <View
                  style={[
                    styles.roleBadge,
                    {
                      backgroundColor:
                        item.role === 'driver'
                          ? isDark ? '#065F46' : '#D1FAE5'
                          : isDark ? '#1E40AF' : '#DBEAFE',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.roleText,
                      {
                        color:
                          item.role === 'driver'
                            ? isDark ? '#A7F3D0' : '#047857'
                            : isDark ? '#BFDBFE' : '#1D4ED8',
                      },
                    ]}
                  >
                    {item.role.toUpperCase()}
                  </Text>
                </View>
              </View>

              <Text style={[styles.detail, { color: colors.textSecondary }]}>
                {t('statusPrefix')} <Text style={{ fontWeight: '600', color: item.status === 'active' ? colors.success : colors.danger }}>{item.status.toUpperCase()}</Text>
              </Text>
              {item.role === 'driver' && (
                <Text style={[styles.detail, { color: colors.textSecondary }]}>
                  {t('verificationPrefix')} <Text style={{ fontWeight: '600', color: colors.textPrimary }}>{(item.verificationStatus || 'unverified').toUpperCase()}</Text>
                </Text>
              )}
            </BaseCard>
          </TouchableOpacity>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: 12, fontSize: 14 },
  list: { padding: theme.spacing.md },
  card: { borderWidth: 1, marginBottom: theme.spacing.sm, padding: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  name: { fontSize: 16, fontWeight: 'bold' },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  roleText: { fontSize: 11, fontWeight: 'bold' },
  detail: { fontSize: 13, marginTop: 4 },
});
