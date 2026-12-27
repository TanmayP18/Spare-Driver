import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ShieldCheck, Star, Route, Ban, UserCheck, Gavel, Hash } from 'lucide-react-native';
import { theme } from '../../theme';
import { AdminService, UserLiveActivity } from '../../services/adminService';
import { UserSummary } from '../../types';
import { getRatingLabel } from '../../utils/driverReviewRatings';
import { AppCard } from '../../components/AppCard';
import { OutstationFastTrackCard } from '../../components/OutstationFastTrackCard';
import { Avatar } from '../../components/Avatar';
import { IconBadge } from '../../components/IconBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { LoadState } from '../../components/SettingsPage';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AdminPill } from './adminBadges';

export const UserDetails = ({ route, navigation }: any) => {
  const { userId } = route.params;
  const [user, setUser] = useState<UserSummary | null>(null);
  const [activity, setActivity] = useState<UserLiveActivity | null>(null);
  const [failed, setFailed] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const fetchUser = async () => {
    setFailed(false);
    try {
      const data = await AdminService.getUserById(userId);
      if (!data) {
        setFailed(true);
        return;
      }
      setUser(data);
      setActivity(await AdminService.getUserLiveActivity(data));
    } catch (e) {
      console.warn('Error loading user details:', e);
      setFailed(true);
    }
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', fetchUser);
    fetchUser();
    return unsub;
  }, [navigation, userId]);

  const handleToggleStatus = async () => {
    if (!user) return;
    const newStatus = user.status === 'active' ? 'suspended' : 'active';
    appAlert(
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
              appAlert(t('success'), t('userStatusChangedMsg', { status: newStatus }), undefined, { variant: 'success' });
            } catch (e: any) {
              appAlert(t('error'), e.message || t('failedUpdateUserStatus'), undefined, { variant: 'danger' });
            }
          },
        },
      ], { variant: newStatus === 'suspended' ? 'danger' : 'confirm' }
    );
  };

  if (!user) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {failed ? (
          <LoadState failed onRetry={fetchUser} />
        ) : (
          <>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
          </>
        )}
      </View>
    );
  }

  const isActive = user.status === 'active';
  const isDriver = user.role === 'driver';
  const footerPad = Math.max(insets.bottom, theme.spacing.md);

  const renderRow = (Icon: typeof Hash, label: string, value: string, valueColor?: string) => (
    <View style={[styles.statRow, { borderBottomColor: colors.borderSubtle }]}>
      <Icon size={16} color={colors.textSecondary} />
      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <Text
        style={[styles.statValue, theme.tabularNums, { color: valueColor ?? colors.textPrimary }]}
      >
        {value}
      </Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 96 + footerPad }]}>
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.headerRow}>
            <Avatar name={user.name} size={56} />
            <View style={styles.headerText}>
              <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={2}>
                {user.name}
              </Text>
              <View style={styles.pillRow}>
                <AdminPill label={user.role.replace('_', ' ').toUpperCase()} tone={isDriver ? 'success' : 'info'} />
                <AdminPill
                  label={isActive ? t('a7_active') : t('a7_suspended')}
                  tone={isActive ? 'success' : 'danger'}
                />
                {user.customerOwnerVerified ? <AdminPill label={t('ctOwner')} tone="success" /> : null}
              </View>
            </View>
          </View>
          <View style={[styles.uidBox, { backgroundColor: colors.surfaceSunken }]}>
            <Text style={[styles.uidLabel, { color: colors.textSecondary }]}>{t('a7_userIdLabel')}</Text>
            <Text style={[styles.uidValue, theme.tabularNums, { color: colors.textPrimary }]} selectable>
              {user.id}
            </Text>
          </View>
        </AppCard>

        {isDriver ? <OutstationFastTrackCard driverId={user.id} /> : null}

        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.sectionHeader}>
            <IconBadge icon={Route} tone="primary" size="sm" />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('platformActivityTitle')}</Text>
          </View>
          {renderRow(
            isActive ? UserCheck : Ban,
            t('accountStatusLabel'),
            user.status.toUpperCase(),
            isActive ? colors.success : colors.danger,
          )}
          {isDriver &&
            renderRow(
              ShieldCheck,
              t('verificationStatusPrefix'),
              (user.verificationStatus || 'unverified').toUpperCase(),
            )}
          {isDriver && renderRow(Star, t('ratingPrefix'), activity ? getRatingLabel(activity, t('ratingNewLabel')) : t('loading'))}
          {renderRow(Route, t('completedTripsPrefix'), activity ? String(activity.completedTrips) : t('loading'))}
        </AppCard>
      </ScrollView>

      <View
        style={[
          styles.footer,
          { backgroundColor: colors.surface, borderTopColor: colors.borderSubtle, paddingBottom: footerPad },
        ]}
      >
        <View style={styles.footerTitleRow}>
          <Gavel size={14} color={colors.textSecondary} />
          <Text style={[styles.footerTitle, { color: colors.textSecondary }]}>
            {t('administrativeControlsTitle')}
          </Text>
        </View>
        <PrimaryButton
          title={isActive ? t('suspendUserAccountBtn') : t('reactivateUserAccountBtn')}
          onPress={handleToggleStatus}
          variant={isActive ? 'danger' : 'primary'}
          icon={isActive ? Ban : UserCheck}
          fullWidth
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: theme.spacing.sm, fontSize: 14 },
  content: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.md, padding: theme.spacing.md },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  headerText: { flex: 1 },
  name: { fontSize: 20, fontWeight: '700' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs, marginTop: theme.spacing.xs },
  uidBox: { marginTop: theme.spacing.md, padding: theme.spacing.sm, borderRadius: theme.radii.md },
  uidLabel: { fontSize: 11, fontWeight: '600', marginBottom: theme.spacing.xxs },
  uidValue: { fontSize: 13 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  sectionTitle: { flex: 1, fontSize: 16, fontWeight: '700' },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  statLabel: { flex: 1, fontSize: 14 },
  statValue: { flexShrink: 0, maxWidth: '55%', fontSize: 14, fontWeight: '700' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginBottom: theme.spacing.sm },
  footerTitle: { fontSize: 12, fontWeight: '600' },
});
