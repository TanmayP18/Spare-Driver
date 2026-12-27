import React, { useCallback, useEffect, useState, useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { BadgeCheck, Building2, ChevronRight, Clock, CloudOff, Heart, Lock, LogOut, LucideIcon, Palette, PhoneCall, Scale, XCircle } from 'lucide-react-native';
import { AppCard } from '../../components/AppCard';
import { FleetPartnerBadge } from '../../components/fleet/FleetPartnerBadge';
import { Avatar } from '../../components/Avatar';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { FormInput } from '../../components/FormInput';
import { IconBadge, IconBadgeTone, resolveTone } from '../../components/IconBadge';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView, SheetScrollView } from '../../components/KeyboardAwareScrollView';
import { LegalTermsModal } from '../../components/LegalTermsModal';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProfileActionList } from '../../components/ProfileActions';
import { ProfileIdentityHeader } from '../../components/ProfileIdentityHeader';
import { SectionHeader } from '../../components/SectionHeader';
import { BusinessDocPicker } from '../../components/fleet/BusinessDocPicker';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAppearanceSummary } from '../../hooks/useAppearanceSummary';
import { useTravelCompany } from '../../hooks/useTravelCompany';
import { AuthService } from '../../services/authService';
import { BookingService } from '../../services/bookingService';
import { DriverService } from '../../services/driverService';
import { PreferredDriversService } from '../../services/preferredDriversService';
import { TravelCompanyService } from '../../services/travelCompanyService';
import { theme } from '../../theme';
import type { DriverSummary } from '../../types';
import type { CustomerTripStats } from '../../utils/bookingLifecycleUtils';
import { appAlert } from '../../utils/appDialog';
import {
  BusinessDocType,
  MAX_COMPANY_FIELD_LENGTH,
  TravelCompanyVerificationDoc,
  validateTravelCompanyOnboarding,
} from '../../utils/travelCompanyUtils';
import { createSubmitLock } from '../../utils/submitGuard';

interface ResubmitForm {
  companyName: string;
  contactPersonName: string;
  cityArea: string;
  fleetSize: string;
  docType: BusinessDocType | null;
  photoUri: string | null;
}

/** Company details, verification status and re-upload, trusted drivers, and app settings. */
export const TravelCompanyProfile = ({ navigation }: any) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const appearanceSummary = useAppearanceSummary();
  const company = useTravelCompany();
  const uid = company?.id;
  const [record, setRecord] = useState<TravelCompanyVerificationDoc | null>(null);
  const [recordFailed, setRecordFailed] = useState(false);
  const [form, setForm] = useState<ResubmitForm | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(createSubmitLock()).current;
  const [trusted, setTrusted] = useState<DriverSummary[]>([]);
  const [tripStats, setTripStats] = useState<CustomerTripStats | null>(null);
  const [trustedOpen, setTrustedOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  const load = useCallback(() => {
    if (!uid) return;
    setRecordFailed(false);
    TravelCompanyService.getTravelCompanyVerification(uid)
      .then(setRecord)
      .catch((e) => {
        console.warn('Company verification not loaded:', e);
        setRecordFailed(true);
      });
    BookingService.getCustomerTripStats(uid).then((stats) => {
      if (stats) setTripStats(stats);
    });
    PreferredDriversService.getPreferredDriverIds(uid)
      .then((ids) => Promise.all(ids.map((id) => DriverService.getDriverById(id).catch(() => undefined))))
      .then((found) => setTrusted(found.filter((d): d is DriverSummary => !!d)))
      .catch((e) => console.warn('Trusted drivers not loaded:', e));
  }, [uid]);

  useEffect(() => {
    load();
    return navigation.addListener('focus', load);
  }, [navigation, load]);

  if (!company) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // A record that could not be read is never called "pending": it may have been rejected.
  const status = company.travelCompanyVerified
    ? 'approved'
    : record?.status === 'rejected'
      ? 'rejected'
      : recordFailed && !record
        ? 'unknown'
        : 'pending';
  const statusMeta: Record<typeof status, { icon: LucideIcon; tone: IconBadgeTone; title: string; body: string }> = {
    approved: { icon: BadgeCheck, tone: 'success', title: t('tcVerifiedTitle'), body: t('tcVerifiedBody') },
    pending: { icon: Clock, tone: 'warning', title: t('tcPendingTitle'), body: t('tcPendingBody') },
    unknown: { icon: CloudOff, tone: 'neutral', title: t('s2StatusUnknownTitle'), body: t('s2StatusUnknownBody') },
    rejected: {
      icon: XCircle,
      tone: 'danger',
      title: t('tcRejectedTitle'),
      body: t('tcRejectedReason', { reason: record?.rejectionReason || '-' }),
    },
  };
  const meta = statusMeta[status];
  const tone = resolveTone(colors, meta.tone, false);

  const openResubmit = () => {
    setErrorKey(null);
    setForm({
      companyName: record?.companyName || company.companyName,
      contactPersonName: record?.contactPersonName || company.contactPersonName,
      cityArea: record?.cityArea || company.cityArea,
      fleetSize: String(record?.fleetSize || company.fleetSize || ''),
      docType: record?.docType ?? null,
      photoUri: null,
    });
  };
  const patch = (next: Partial<ResubmitForm>) => {
    setErrorKey(null);
    setForm((prev) => (prev ? { ...prev, ...next } : prev));
  };

  const resubmit = async () => {
    if (!form || saving) return;
    const fleetSize = Number(form.fleetSize);
    const check = validateTravelCompanyOnboarding({ ...form, fleetSize, docPhotoUri: form.photoUri });
    if (!check.valid) {
      setErrorKey(check.errorKey);
      return;
    }
    if (!saveLock.acquire()) return;
    setSaving(true);
    try {
      setRecord(
        await TravelCompanyService.submitTravelCompanyVerification(company, {
          companyName: form.companyName,
          contactPersonName: form.contactPersonName,
          cityArea: form.cityArea,
          fleetSize,
          docType: form.docType!,
          photoUri: form.photoUri!,
        }),
      );
      setForm(null);
    } catch {
      appAlert(t('error'), t('ctSubmitFailed'), undefined, { variant: 'danger' });
    } finally {
      saveLock.release();
      setSaving(false);
    }
  };

  const logout = () =>
    appAlert(
      t('logout'),
      t('confirmLogout'),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('logout'), style: 'destructive', onPress: () => AuthService.logout() },
      ],
      { variant: 'danger' },
    );

  const details = [
    { label: t('tcCompanyName'), value: company.companyName },
    { label: t('tcContactName'), value: company.contactPersonName },
    { label: t('mobileNumber'), value: company.phone },
    { label: t('email'), value: company.email },
    { label: t('tcCity'), value: company.cityArea },
    { label: t('tcFleetSize'), value: String(company.fleetSize) },
  ];
  return (
    <KeyboardAvoidingContainer style={[styles.flex, { backgroundColor: colors.background }]}>
      <KeyboardAwareScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <ProfileIdentityHeader
          avatar={<IconBadge icon={Building2} tone="primary" size="lg" shape="circle" />}
          name={company.companyName}
          subtitle={t('travelCompanyLabel')}
          stats={[
            { value: String(tripStats?.total ?? '–'), label: t('totalLabel') },
            { value: String(tripStats?.completed ?? '–'), label: t('completedLabel') },
            { value: String(company.fleetSize), label: t('tcFleetSize') },
          ]}
        >
          {status === 'approved' ? <FleetPartnerBadge booking={{ isTravelCompanyBooking: true }} style={styles.badge} /> : null}
        </ProfileIdentityHeader>

        {status === 'approved' ? null : (
          <AppCard variant="featured" padding="md" style={styles.gapTop}>
            <View style={[styles.status, { backgroundColor: tone.bg }]} testID={`company-status-${status}`}>
              <meta.icon size={20} color={tone.fg} />
              <View style={styles.flex}>
                <Text style={[styles.label, { color: tone.fg }]}>{meta.title}</Text>
                <Text style={[styles.small, { color: tone.fg }]}>{meta.body}</Text>
              </View>
            </View>
            {status === 'rejected' ? (
              <PrimaryButton title={t('tcResubmitBtn')} fullWidth onPress={openResubmit} style={styles.gapTop} testID="company-resubmit" />
            ) : null}
            {status === 'unknown' ? (
              <PrimaryButton title={t('uxRetry')} variant="outline" fullWidth onPress={load} style={styles.gapTop} testID="company-status-retry" />
            ) : null}
          </AppCard>
        )}

        <SectionHeader title={t('travelCompanyLabel')} style={styles.section} />
        <ProfileActionList
          actions={[
            {
              key: 'verification',
              icon: BadgeCheck,
              tone: 'success',
              label: t('tcVerificationRow'),
              onPress:
                status === 'rejected'
                  ? openResubmit
                  : () => appAlert(meta.title, meta.body, undefined, { variant: 'info' }),
              badge: t(status === 'approved' ? 'verified' : status === 'rejected' ? 'tcRejectedShort' : status === 'unknown' ? 'ahCountFailed' : 'pendingVerification'),
              badgeActive: status === 'approved',
              testID: 'company-row-verification',
            },
            {
              key: 'details',
              icon: Building2,
              label: t('tcDetailsTitle'),
              sub: [company.contactPersonName, company.cityArea].filter(Boolean).join(' · '),
              onPress: () => setDetailsOpen(true),
              testID: 'company-row-details',
            },
            {
              key: 'trusted',
              icon: Heart,
              tone: 'danger',
              label: t('tcTrustedRow'),
              onPress: () => setTrustedOpen(true),
              badge: String(trusted.length),
              badgeActive: trusted.length > 0,
              testID: 'company-trusted-drivers',
            },
          ]}
        />

        <SectionHeader title={t('dpAccount')} style={styles.section} />
        <ProfileActionList
          actions={[
            {
              key: 'safety',
              icon: PhoneCall,
              tone: 'danger',
              label: t('phSafetyRow'),
              onPress: () => navigation.navigate('CustomerSafety'),
              testID: 'company-row-safety',
            },
            {
              key: 'appearance',
              icon: Palette,
              label: t('phAppearance'),
              sub: appearanceSummary,
              onPress: () => navigation.navigate('CompanyAppearance'),
              testID: 'company-row-appearance',
            },
            {
              key: 'terms',
              icon: Scale,
              tone: 'info',
              label: t('profileTermsRowTitle'),
              onPress: () => setTermsOpen(true),
              testID: 'company-row-terms',
            },
            {
              key: 'logout',
              icon: LogOut,
              tone: 'danger',
              label: t('logout'),
              onPress: logout,
              testID: 'company-row-logout',
            },
          ]}
        />
      </KeyboardAwareScrollView>

      <BottomSheetModal visible={detailsOpen} onClose={() => setDetailsOpen(false)} title={t('tcDetailsTitle')}>
        <SheetScrollView>
          {details.map(({ label, value }) => (
            <View key={label} style={styles.detail}>
              <Text style={[styles.small, { color: colors.textSecondary }]}>{label}</Text>
              <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{value || '-'}</Text>
            </View>
          ))}
          {status === 'rejected' ? null : (
            <View style={[styles.lockNote, { backgroundColor: colors.surfaceSunken }]} testID="company-details-lock">
              <Lock size={16} color={colors.textSecondary} />
              <Text style={[styles.small, styles.flex, { color: colors.textSecondary }]}>
                {t(status === 'approved' ? 's2CompanyLockApproved' : 's2CompanyLockPending')}
              </Text>
            </View>
          )}
        </SheetScrollView>
      </BottomSheetModal>

      <LegalTermsModal visible={termsOpen} onClose={() => setTermsOpen(false)} />

      <BottomSheetModal
        visible={trustedOpen}
        onClose={() => setTrustedOpen(false)}
        title={t('tcTrustedDrivers', { count: trusted.length })}
      >
        <SheetScrollView>
          {trusted.length === 0 ? (
            <Text style={[styles.body, { color: colors.textSecondary }]}>{t('tcTrustedEmpty')}</Text>
          ) : null}
          {trusted.map((driver) => (
            <Pressable
              key={driver.id}
              accessibilityRole="button"
              accessibilityLabel={driver.name}
              onPress={() => {
                setTrustedOpen(false);
                navigation.navigate('DriverProfile', { driverId: driver.id });
              }}
              style={styles.link}
            >
              <Avatar name={driver.name} initials={driver.initials} photoUrl={driver.photoUrl} size={40} />
              <Text style={[styles.linkText, { color: colors.textPrimary }]}>{driver.name}</Text>
              <ChevronRight size={20} color={colors.textSecondary} />
            </Pressable>
          ))}
        </SheetScrollView>
      </BottomSheetModal>

      <BottomSheetModal visible={form !== null} onClose={() => setForm(null)} title={t('tcResubmitBtn')}>
        {form ? (
          <SheetScrollView>
            <FormInput
              label={t('tcCompanyName')}
              value={form.companyName}
              onChangeText={(companyName) => patch({ companyName })}
              maxLength={MAX_COMPANY_FIELD_LENGTH}
            />
            <FormInput
              label={t('tcContactName')}
              value={form.contactPersonName}
              onChangeText={(contactPersonName) => patch({ contactPersonName })}
              maxLength={MAX_COMPANY_FIELD_LENGTH}
            />
            <FormInput
              label={t('tcCity')}
              value={form.cityArea}
              onChangeText={(cityArea) => patch({ cityArea })}
              maxLength={MAX_COMPANY_FIELD_LENGTH}
            />
            <FormInput
              label={t('tcFleetSize')}
              value={form.fleetSize}
              onChangeText={(text) => patch({ fleetSize: text.replace(/[^0-9]/g, '') })}
              keyboardType="number-pad"
              maxLength={4}
            />
            <BusinessDocPicker
              docType={form.docType}
              photoUri={form.photoUri}
              onChangeType={(docType) => patch({ docType })}
              onChangePhoto={(photoUri) => patch({ photoUri })}
            />
            {errorKey ? <Text style={[styles.body, { color: colors.danger }]}>{t(errorKey)}</Text> : null}
            <PrimaryButton title={t('submit')} onPress={resubmit} loading={saving} disabled={saving} fullWidth />
          </SheetScrollView>
        ) : null}
      </BottomSheetModal>
    </KeyboardAvoidingContainer>
  );
};

const styles = StyleSheet.create({
  badge: { marginTop: 0 },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
  small: { ...theme.typography.small },
  label: { ...theme.typography.label },
  body: { ...theme.typography.bodyMd, marginBottom: theme.spacing.md },
  status: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
  },
  gapTop: { marginTop: theme.spacing.md },
  section: { marginTop: theme.spacing.lg },
  detail: { paddingVertical: theme.spacing.xs },
  detailValue: { ...theme.typography.bodyMd },
  lockNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    marginTop: theme.spacing.md,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: theme.minTouch,
    padding: theme.spacing.md,
  },
  linkText: { ...theme.typography.label, flex: 1 },
});
