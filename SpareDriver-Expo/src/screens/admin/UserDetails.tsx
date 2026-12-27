import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { LoadFailedState } from '../../components/EmptyState';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AdminPill, roleLabelKey } from './adminBadges';
import { createSubmitLock } from '../../utils/submitGuard';
import { driverVerificationLabelKey } from '../../utils/verificationRules';

export const UserDetails = ({ route, navigation }: any) => {
  const { userId } = route.params;
  const [user, setUser] = useState<UserSummary | null>(null);
  const [activity, setActivity] = useState<UserLiveActivity | null>(null);
  const [failed, setFailed] = useState(false);
  const [activityFailed, setActivityFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const statusLock = useRef(createSubmitLock()).current;

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const fetchUser = useCallback(async () => {
    setFailed(false);
    try {
      const data = await AdminService.getUserById(userId, { throwOnError: true });
      if (!data) {
        setFailed(true);
        return;
      }
      setUser(data);
      setActivityFailed(false);
      try {
        setActivity(await AdminService.getUserLiveActivity(data));
      } catch (e) {
        console.warn('Live activity not loaded:', e);
        setActivityFailed(true);
      }
    } catch (e) {
      console.warn('Error loading user details:', e);
      setFailed(true);
    }
  }, [userId]);

  useEffect(() => {
    const unsub = navigation.addListener('focus', fetchUser);
    fetchUser();
    return unsub;
  }, [navigation, fetchUser]);

  const handleToggleStatus = async () => {
    if (!user) return;
    const newStatus = user.status === 'active' ? 'suspended' : 'active';
    appAlert(
      newStatus === 'suspended' ? t('suspendAccountTitle') : t('reactivateAccountTitle'),
      t('confirmUserStatusMsg', { status: t(newStatus === 'suspended' ? 'a7_suspended' : 'a7_active') }),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('confirm'),
          style: newStatus === 'suspended' ? 'destructive' : 'default',
          onPress: async () => {
            if (!statusLock.acquire()) return;
            setSaving(true);
            try {
              await AdminService.updateUserStatus(user.id, newStatus);
              setUser({ ...user, status: newStatus });
              appAlert(t('success'), t('userStatusChangedMsg', { status: t(newStatus === 'suspended' ? 'a7_suspended' : 'a7_active') }), undefined, { variant: 'success' });
            } catch (e) {
              console.warn('Account status not saved:', e);
              appAlert(t('error'), t('failedUpdateUserStatus'), undefined, { variant: 'danger' });
            } finally {
              statusLock.release();
              setSaving(false);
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
          <LoadFailedState onRetry={fetchUser} />
        ) : (
          <>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
          </>
        )}
      </View>
    );
  }

  const pendingText = t(activityFailed ? 'ahCountFailed' : 'loading');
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
                <AdminPill label={t(roleLabelKey(user.role))} tone={isDriver ? 'success' : 'info'} />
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
            t(isActive ? 'a7_active' : 'a7_suspended'),
            isActive ? colors.success : colors.danger,
          )}
          {isDriver &&
            renderRow(
              ShieldCheck,
              t('verificationStatusPrefix'),
              t(driverVerificationLabelKey(user.verificationStatus)),
            )}
          {isDriver && renderRow(Star, t('ratingPrefix'), activity ? getRatingLabel(activity, t('ratingNewLabel')) : pendingText)}
          {renderRow(Route, t('completedTripsPrefix'), activity ? String(activity.completedTrips ?? t('ahCountFailed')) : pendingText)}
          {activityFailed || activity?.completedTrips === null ? (
            <PrimaryButton title={t('uxRetry')} variant="outline" size="sm" onPress={fetchUser} style={styles.retry} testID="user-activity-retry" />
          ) : null}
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
          loading={saving}
          disabled={saving}
          testID="user-status-toggle"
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
  retry: { marginTop: theme.spacing.sm },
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
