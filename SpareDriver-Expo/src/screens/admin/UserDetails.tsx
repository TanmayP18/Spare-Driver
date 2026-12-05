import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { UserSummary } from '../../types';
import { formatRating } from '../../utils/formatters';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const UserDetails = ({ route, navigation }: any) => {
  const { userId } = route.params;
  const [user, setUser] = useState<UserSummary | null>(null);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const fetchUser = async () => {
    const data = await AdminService.getUserById(userId);
    if (data) setUser(data);
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', fetchUser);
    fetchUser();
    return unsub;
  }, [navigation, userId]);

  const handleToggleStatus = async () => {
    if (!user) return;
    const newStatus = user.status === 'active' ? 'suspended' : 'active';
    Alert.alert(
      newStatus === 'suspended' ? t('suspendAccountTitle') : t('reactivateAccountTitle'),
      t('confirmUserStatusMsg', { status: newStatus }),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('confirm'),
          style: newStatus === 'suspended' ? 'destructive' : 'default',
          onPress: async () => {
            try {
              await AdminService.updateUserStatus(user.id, newStatus);
              setUser({ ...user, status: newStatus });
              Alert.alert(t('success'), t('userStatusChangedMsg', { status: newStatus }));
            } catch (e: any) {
              Alert.alert(t('error'), e.message || t('failedUpdateUserStatus'));
            }
          },
        },
      ]
    );
  };

  if (!user) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.name, { color: colors.textPrimary }]}>{user.name}</Text>
          <View
            style={[
              styles.roleBadge,
              {
                backgroundColor:
                  user.role === 'driver'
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
                    user.role === 'driver'
                      ? isDark ? '#A7F3D0' : '#047857'
                      : isDark ? '#BFDBFE' : '#1D4ED8',
                },
              ]}
            >
              {user.role.toUpperCase()}
            </Text>
          </View>
        </View>

        <Text style={[styles.detailText, { color: colors.textSecondary }]}>UID: {user.id}</Text>
        <Text style={[styles.detailText, { color: colors.textSecondary }]}>
          {t('accountStatusLabel')}{' '}
          <Text style={{ fontWeight: 'bold', color: user.status === 'active' ? colors.success : colors.danger }}>
            {user.status.toUpperCase()}
          </Text>
        </Text>
        
        {user.role === 'driver' && (
          <>
            <Text style={[styles.detailText, { color: colors.textSecondary }]}>
              {t('verificationStatusPrefix')}{' '}
              <Text style={{ fontWeight: 'bold', color: colors.textPrimary }}>
                {(user.verificationStatus || 'unverified').toUpperCase()}
              </Text>
            </Text>
            <Text style={[styles.detailText, { color: colors.textSecondary }]}>
              {t('ratingPrefix')} ★ {formatRating(user.rating)}
            </Text>
          </>
        )}
      </BaseCard>

      <BaseCard style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('platformActivityTitle')}</Text>
        <View style={[styles.statRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('completedTripsPrefix')}</Text>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>{user.completedTrips}</Text>
        </View>
      </BaseCard>

      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('administrativeControlsTitle')}</Text>
      <PrimaryButton
        title={user.status === 'active' ? t('suspendUserAccountBtn') : t('reactivateUserAccountBtn')}
        onPress={handleToggleStatus}
        style={[
          styles.actionBtn,
          {
            backgroundColor: user.status === 'active' ? 'transparent' : colors.primary,
            borderColor: colors.danger,
            borderWidth: user.status === 'active' ? 1 : 0,
          },
        ]}
        textStyle={{ color: user.status === 'active' ? colors.danger : '#FFFFFF' }}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: 12, fontSize: 14 },
  content: { padding: theme.spacing.md },
  card: { borderWidth: 1, marginBottom: theme.spacing.md, padding: theme.spacing.md },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  name: { fontSize: 20, fontWeight: 'bold' },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  roleText: { fontSize: 11, fontWeight: 'bold' },
  detailText: { fontSize: 14, marginBottom: 4 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: theme.spacing.sm, marginTop: theme.spacing.xs },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1 },
  statLabel: { fontSize: 14 },
  statValue: { fontSize: 14, fontWeight: 'bold' },
  actionBtn: { marginTop: 8 },
});
