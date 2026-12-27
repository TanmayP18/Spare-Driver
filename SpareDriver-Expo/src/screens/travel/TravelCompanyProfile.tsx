import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { BadgeCheck, Building2, ChevronRight, Clock, Heart, LogOut, LucideIcon, Scale, XCircle } from 'lucide-react-native';
import { AppCard } from '../../components/AppCard';
import { Avatar } from '../../components/Avatar';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { EmergencyContactCard } from '../../components/EmergencyContactCard';
import { FormInput } from '../../components/FormInput';
import { IconBadge, IconBadgeTone, resolveTone } from '../../components/IconBadge';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView, SheetScrollView } from '../../components/KeyboardAwareScrollView';
import { LanguageSelector } from '../../components/LanguageSelector';
import { LegalTermsModal } from '../../components/LegalTermsModal';
import { NotificationPermissionRow } from '../../components/NotificationPermissionRow';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ThemeSelector } from '../../components/ThemeSelector';
import { BusinessDocPicker } from '../../components/fleet/BusinessDocPicker';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTravelCompany } from '../../hooks/useTravelCompany';
import { AuthService } from '../../services/authService';
import { DriverService } from '../../services/driverService';
import { PreferredDriversService } from '../../services/preferredDriversService';
import { TravelCompanyService } from '../../services/travelCompanyService';
import { theme } from '../../theme';
import type { DriverSummary } from '../../types';
import { appAlert } from '../../utils/appDialog';
import {
  BusinessDocType,
  MAX_COMPANY_FIELD_LENGTH,
  TravelCompanyVerificationDoc,
  validateTravelCompanyOnboarding,
} from '../../utils/travelCompanyUtils';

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
  const company = useTravelCompany();
  const uid = company?.id;
  const [record, setRecord] = useState<TravelCompanyVerificationDoc | null>(null);
  const [form, setForm] = useState<ResubmitForm | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [trusted, setTrusted] = useState<DriverSummary[]>([]);
  const [trustedOpen, setTrustedOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  const load = useCallback(() => {
    if (!uid) return;
    TravelCompanyService.getTravelCompanyVerification(uid)
      .then(setRecord)
      .catch((e) => console.warn('Company verification not loaded:', e));
    PreferredDriversService.getPreferredDriverIds(uid)
      .then((ids) => Promise.all(ids.map((id) => DriverService.getDriverById(id).catch(() => undefined))))
      .then((found) => setTrusted(found.filter((d): d is DriverSummary => !!d)));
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

  const status = company.travelCompanyVerified ? 'approved' : record?.status === 'rejected' ? 'rejected' : 'pending';
  const statusMeta: Record<typeof status, { icon: LucideIcon; tone: IconBadgeTone; title: string; body: string }> = {
    approved: { icon: BadgeCheck, tone: 'success', title: t('tcVerifiedTitle'), body: t('tcVerifiedBody') },
    pending: { icon: Clock, tone: 'warning', title: t('tcPendingTitle'), body: t('tcPendingBody') },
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
  const linkRow = (icon: LucideIcon, title: string, onPress: () => void, testID?: string) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      testID={testID}
      style={({ pressed }) => [styles.link, pressed && { backgroundColor: colors.surfaceSunken }]}
    >
      <IconBadge icon={icon} tone="primary" size="sm" />
      <Text style={[styles.linkText, { color: colors.textPrimary }]}>{title}</Text>
      <ChevronRight size={20} color={colors.textSecondary} />
    </Pressable>
  );

  return (
    <KeyboardAvoidingContainer style={[styles.flex, { backgroundColor: colors.background }]}>
      <KeyboardAwareScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <AppCard variant="elevated" padding="lg">
          <View style={styles.hero}>
            <IconBadge icon={Building2} tone="primary" size="lg" />
            <View style={styles.flex}>
              <Text style={[styles.name, { color: colors.textPrimary }]}>{company.companyName}</Text>
              <Text style={[styles.small, { color: colors.textSecondary }]}>{t('travelCompanyLabel')}</Text>
            </View>
          </View>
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
        </AppCard>

        <Text style={[styles.group, { color: colors.textSecondary }]}>{t('tcDetailsTitle')}</Text>
        <AppCard variant="elevated" padding="md">
          {details.map(({ label, value }) => (
            <View key={label} style={styles.detail}>
              <Text style={[styles.small, { color: colors.textSecondary }]}>{label}</Text>
              <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{value || '-'}</Text>
            </View>
          ))}
        </AppCard>

        <Text style={[styles.group, { color: colors.textSecondary }]}>{t('c5b_appearanceLanguage')}</Text>
        <AppCard variant="elevated" padding="md">
          <Text style={[styles.label, styles.gapBottom, { color: colors.textPrimary }]}>{t('theme')}</Text>
          <ThemeSelector />
          <View style={styles.language}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>{t('language')}</Text>
            <LanguageSelector compact />
          </View>
          <NotificationPermissionRow />
        </AppCard>

        <Text style={[styles.group, { color: colors.textSecondary }]}>{t('ecSectionLabel')}</Text>
        <EmergencyContactCard />

        <Text style={[styles.group, { color: colors.textSecondary }]}>{t('c5b_account')}</Text>
        <AppCard variant="elevated" padding="none">
          {linkRow(Heart, t('tcTrustedDrivers', { count: trusted.length }), () => setTrustedOpen(true), 'company-trusted-drivers')}
          {linkRow(Scale, t('profileTermsRowTitle'), () => setTermsOpen(true))}
        </AppCard>

        <PrimaryButton title={t('logout')} variant="danger" icon={LogOut} fullWidth onPress={logout} style={styles.logout} />
      </KeyboardAwareScrollView>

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
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
  hero: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  name: { ...theme.typography.heading },
  small: { ...theme.typography.small },
  label: { ...theme.typography.label },
  body: { ...theme.typography.bodyMd, marginBottom: theme.spacing.md },
  status: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    marginTop: theme.spacing.md,
  },
  gapTop: { marginTop: theme.spacing.md },
  gapBottom: { marginBottom: theme.spacing.sm },
  group: { ...theme.typography.label, marginTop: theme.spacing.lg, marginBottom: theme.spacing.sm },
  detail: { paddingVertical: theme.spacing.xs },
  detailValue: { ...theme.typography.bodyMd },
  language: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: theme.spacing.md,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: theme.minTouch,
    padding: theme.spacing.md,
  },
  linkText: { ...theme.typography.label, flex: 1 },
  logout: { marginTop: theme.spacing.lg },
});
