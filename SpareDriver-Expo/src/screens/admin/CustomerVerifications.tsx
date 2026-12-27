import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, RefreshControl, StyleSheet, View } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Car, CheckCircle2, FileCheck2, Info, XCircle } from 'lucide-react-native';
import { AppCard } from '../../components/AppCard';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { FormInput } from '../../components/FormInput';
import { SheetScrollView } from '../../components/KeyboardAwareScrollView';
import { OptionChips } from '../../components/OptionChips';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { CustomerService } from '../../services/customerService';
import { CustomerVerificationService, MIN_REJECTION_REASON_LENGTH } from '../../services/customerVerificationService';
import { theme } from '../../theme';
import { appAlert } from '../../utils/appDialog';
import { CustomerVerificationDoc } from '../../utils/customerTrustUtils';
import { formatIstDate } from '../../utils/istFormat';
import { EmptyState, LoadFailedState } from '../../components/EmptyState';
import { ScreenHero } from '../../components/ScreenHero';
import { createSubmitLock } from '../../utils/submitGuard';

type QueueItem = CustomerVerificationDoc & { name: string };

const REASON_KEYS = ['covReasonBlurry', 'covReasonWrongDoc', 'covReasonExpired'] as const;

/** Admin queue for customers' RC / Driving Licence uploads (Level 2 "Verified Owner"). */
export const CustomerVerifications = ({ navigation }: any) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<QueueItem[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const decideLock = useRef(createSubmitLock()).current;
  const [rejecting, setRejecting] = useState<QueueItem | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState(false);

  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      const pending = await CustomerVerificationService.getPending();
      setItems(
        await Promise.all(
          pending.map(async (item) => ({
            ...item,
            name: (await CustomerService.getCustomerProfile(item.uid))?.name || item.uid,
          })),
        ),
      );
    } catch (e) {
      console.warn('Customer verifications not loaded:', e);
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
    return navigation.addListener('focus', load);
  }, [navigation, load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const decide = async (item: QueueItem, approved: boolean, rejectionReason?: string) => {
    if (!decideLock.acquire()) return;
    setBusy(true);
    try {
      await CustomerVerificationService.review(item.uid, approved, rejectionReason);
      setRejecting(null);
      await load();
    } catch {
      appAlert(t('error'), t('covActionFailed'), undefined, { variant: 'danger' });
    } finally {
      decideLock.release();
      setBusy(false);
    }
  };

  const confirmApprove = (item: QueueItem) =>
    appAlert(
      t('covApproveTitle'),
      t('covApproveBody', { name: item.name }),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('covApproveBtn'), onPress: () => decide(item, true) },
      ],
      { variant: 'confirm' },
    );

  const openReject = (item: QueueItem) => {
    setReason('');
    setReasonError(false);
    setRejecting(item);
  };

  const submitReject = () => {
    if (reason.trim().length < MIN_REJECTION_REASON_LENGTH) {
      setReasonError(true);
      return;
    }
    if (rejecting) decide(rejecting, false, reason);
  };

  if (!items) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {loadFailed ? <LoadFailedState onRetry={load} /> : <ActivityIndicator size="large" color={colors.primary} />}
      </View>
    );
  }

  const renderItem = ({ item }: { item: QueueItem }) => (
    <AppCard variant="elevated" padding="md" style={styles.card}>
      <Text style={[styles.name, { color: colors.textPrimary }]}>{item.name}</Text>
      <Text style={[styles.meta, { color: colors.textSecondary }]}>
        {[
          t(`ctDoc_${item.docType}`),
          item.vehicleNumber,
          item.submittedAt ? t('covSubmitted', { date: formatIstDate(item.submittedAt) }) : '',
        ]
          .filter(Boolean)
          .join(' · ')}
      </Text>
      <Image
        source={{ uri: item.photoUri }}
        style={[styles.photo, { backgroundColor: colors.surfaceSunken }]}
        resizeMode="contain"
        accessibilityLabel={t(`ctDoc_${item.docType}`)}
      />
      <View style={styles.actions}>
        <PrimaryButton
          title={t('covRejectBtn')}
          variant="danger"
          icon={XCircle}
          disabled={busy}
          onPress={() => openReject(item)}
          style={styles.actionBtn}
        />
        <PrimaryButton
          title={t('covApproveBtn')}
          icon={CheckCircle2}
          disabled={busy}
          onPress={() => confirmApprove(item)}
          style={styles.actionBtn}
        />
      </View>
    </AppCard>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.uid}
        renderItem={renderItem}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + theme.spacing.xl }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View>
            <ScreenHero icon={Car} title={t('covTitle')} subtitle={t('s2OwnersSub')} testID="owners-hero" />
            <View style={[styles.notice, { backgroundColor: colors.infoSoft }]}>
              <Info size={16} color={colors.infoSoftText} />
              <Text style={[styles.noticeText, { color: colors.infoSoftText }]}>{t('covPolicy')}</Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <EmptyState icon={FileCheck2} tone="success" title={t('s2CaughtUp')} body={t('s2CaughtUpBody')} testID="owners-empty" />
        }
      />

      <BottomSheetModal
        visible={rejecting !== null}
        onClose={() => setRejecting(null)}
        title={t('covRejectTitle')}
        subtitle={t('covRejectSub')}
      >
        <SheetScrollView>
          <OptionChips
            options={REASON_KEYS.map((key) => ({ key, label: t(key) }))}
            selected={REASON_KEYS.find((key) => t(key) === reason) ?? null}
            onSelect={(key) => {
              setReason(t(key));
              setReasonError(false);
            }}
          />
          <FormInput
            label={t('covReasonLabel')}
            value={reason}
            onChangeText={(text) => {
              setReason(text);
              setReasonError(false);
            }}
            maxLength={200}
            error={reasonError ? t('covReasonShort') : undefined}
          />
          <PrimaryButton
            title={t('covRejectBtn')}
            variant="danger"
            onPress={submitReject}
            loading={busy}
            disabled={busy}
            fullWidth
          />
        </SheetScrollView>
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: theme.spacing.md },
  notice: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  noticeText: { ...theme.typography.small, flex: 1 },
  card: { marginBottom: theme.spacing.md },
  name: { ...theme.typography.subheading },
  meta: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  photo: { width: '100%', height: 260, borderRadius: theme.radii.md, marginTop: theme.spacing.md },
  actions: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md },
  actionBtn: { flex: 1 },
});
