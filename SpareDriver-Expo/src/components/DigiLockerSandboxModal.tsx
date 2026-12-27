import React, { useMemo, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { AppText as Text } from './AppText';
import { Check, CircleCheckBig, FlaskConical, ShieldCheck, Clock } from 'lucide-react-native';
import { theme } from '../theme';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { DigiLockerSession } from '../types';
import { DigiLockerService, SANDBOX_SAMPLE_DL } from '../services/digilockerService';
import { PrimaryButton } from './PrimaryButton';
import { BottomSheetModal } from './BottomSheetModal';
import { SheetScrollView } from './KeyboardAwareScrollView';
import { IconBadge } from './IconBadge';

interface Props {
  visible: boolean;
  driverId: string;
  driverName: string;
  onClose: () => void;
  onSessionCreated: (session: DigiLockerSession) => void;
  onAutoFillSample: (sample: {
    expiryDate: string;
    vehicleClasses: string[];
    session: DigiLockerSession;
  }) => void;
}

export const DigiLockerSandboxModal: React.FC<Props> = ({
  visible,
  driverId,
  driverName,
  onClose,
  onSessionCreated,
  onAutoFillSample,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [consentChecked, setConsentChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<DigiLockerSession | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const oauthPreview = useMemo(
    () => DigiLockerService.buildSandboxAuthorizePreview(driverId || 'drv_demo'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [driverId, visible],
  );

  const resetAndClose = () => {
    setStep(1);
    setConsentChecked(false);
    setErrorMsg(null);
    onClose();
  };

  const handleAuthorizeSandbox = async () => {
    if (!consentChecked || loading) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const created = await DigiLockerService.runOAuth2SandboxDemo(
        driverId || 'drv_demo',
        driverName || 'Driver',
        true,
      );
      setSession(created);
      onSessionCreated(created);
      setStep(3);
    } catch (e) {
      console.warn('DigiLocker sandbox demo failed:', e);
      setErrorMsg(t('digiSandboxFailedMsg'));
    } finally {
      setLoading(false);
    }
  };

  const handleApplyAutoFill = () => {
    if (!session) return;
    onAutoFillSample({
      expiryDate: SANDBOX_SAMPLE_DL.expiryDate,
      vehicleClasses: [...SANDBOX_SAMPLE_DL.vehicleClasses],
      session,
    });
    resetAndClose();
  };

  const progressPct = Math.round((step / 3) * 100);

  return (
    <BottomSheetModal visible={visible} onClose={resetAndClose} showClose={false}>
      <SheetScrollView>
        <View style={styles.headerRow}>
          <IconBadge icon={ShieldCheck} tone="success" size="lg" />
          <View style={styles.flexText}>
            <Text style={[theme.typography.heading, { color: colors.textPrimary }]}>
              {t('digiSandboxModalTitle')}
            </Text>
            <Text style={[theme.typography.small, theme.tabularNums, { color: colors.textSecondary }]}>
              {t('digiSandboxStepCounter', { step })}
            </Text>
          </View>
        </View>

        <View style={styles.pillRow}>
          <View style={[styles.pill, { backgroundColor: colors.infoSoft }]}>
            <FlaskConical size={14} color={colors.infoSoftText} strokeWidth={2.2} />
            <Text style={[theme.typography.micro, { color: colors.infoSoftText }]}>
              {t('d6b_sandboxPill')}
            </Text>
          </View>
        </View>
        <Text style={[theme.typography.small, styles.badgeNote, { color: colors.textSecondary }]}>
          {t('digiSandboxPermanentBadge')}
        </Text>

        <View style={[styles.track, { backgroundColor: colors.surfaceSunken }]}>
          <View
            style={[
              styles.fill,
              {
                width: `${progressPct}%`,
                backgroundColor: step === 3 ? colors.success : colors.primary,
              },
            ]}
          />
        </View>

        {step === 1 && (
          <View>
            <Text style={[theme.typography.bodyMd, styles.body, { color: colors.textSecondary }]}>
              {t('digiSandboxStep1Desc')}
            </Text>
            <View
              style={[
                styles.codeBox,
                { backgroundColor: colors.inputBackground, borderColor: colors.borderSubtle },
              ]}
            >
              <Text style={[theme.typography.micro, { color: colors.textSecondary }]}>
                {t('d6b_oauthUrlLabel')}
              </Text>
              <Text style={[styles.codeVal, { color: colors.inputText }]} numberOfLines={3}>
                {oauthPreview.authorizeUrl}
              </Text>
              <Text style={[theme.typography.micro, styles.codeGap, { color: colors.textSecondary }]}>
                {t('d6b_scopesLabel')}
              </Text>
              <Text style={[styles.codeVal, { color: colors.inputText }]}>
                {oauthPreview.scopes.join(', ')}
              </Text>
              <View style={[styles.inlinePill, { backgroundColor: colors.successSoft }]}>
                <ShieldCheck size={12} color={colors.successSoftText} strokeWidth={2.4} />
                <Text style={[theme.typography.micro, styles.pillText, { color: colors.successSoftText }]}>
                  {oauthPreview.codeChallengeMethod} · {t('d6b_pkceNoAadhaar')}
                </Text>
              </View>
            </View>
            <PrimaryButton title={t('digiSandboxContinueStep2Btn')} onPress={() => setStep(2)} fullWidth />
          </View>
        )}

        {step === 2 && (
          <View>
            <Text style={[theme.typography.bodyMd, styles.body, { color: colors.textSecondary }]}>
              {t('digiSandboxStep2Desc')}
            </Text>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: consentChecked }}
              accessibilityLabel={t('digiSandboxConsentCheckbox')}
              onPress={() => setConsentChecked(v => !v)}
              style={({ pressed }) => [
                styles.consentRow,
                {
                  borderColor: consentChecked ? colors.primary : colors.borderSubtle,
                  backgroundColor: colors.inputBackground,
                  transform: [{ scale: pressed ? theme.motion.pressScale : 1 }],
                },
              ]}
            >
              <View
                style={[
                  styles.checkbox,
                  {
                    borderColor: consentChecked ? colors.primary : colors.borderStrong,
                    backgroundColor: consentChecked ? colors.primary : 'transparent',
                  },
                ]}
              >
                {consentChecked ? <Check size={14} color={colors.textOnPrimary} strokeWidth={3} /> : null}
              </View>
              <Text style={[theme.typography.small, styles.flexText, { color: colors.textPrimary }]}>
                {t('digiSandboxConsentCheckbox')}
              </Text>
            </Pressable>

            {errorMsg ? (
              <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
                <Text style={[theme.typography.small, { color: colors.dangerSoftText }]}>{errorMsg}</Text>
              </View>
            ) : null}

            <PrimaryButton
              title={t('digiSandboxFetchDlBtn')}
              onPress={handleAuthorizeSandbox}
              disabled={!consentChecked}
              loading={loading}
              icon={ShieldCheck}
              fullWidth
            />
          </View>
        )}

        {step === 3 && session && (
          <View>
            <View style={[styles.resultCard, { backgroundColor: colors.successSoft }]}>
              <View style={styles.resultHeader}>
                <CircleCheckBig size={20} color={colors.successSoftText} strokeWidth={2.4} />
                <Text style={[theme.typography.label, styles.flexText, { color: colors.successSoftText }]}>
                  {t('digiSandboxStep3Success')}
                </Text>
              </View>
              <View
                style={[
                  styles.resultBody,
                  { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                ]}
              >
                <ResultRow
                  label={t('digiSandboxSampleDlLabel')}
                  value={SANDBOX_SAMPLE_DL.documentNumberMasked}
                />
                <ResultRow
                  label={t('dlVehicleClassesLabel')}
                  value={SANDBOX_SAMPLE_DL.vehicleClasses.join(', ')}
                />
                <ResultRow label={t('dlExpiryDateLabel')} value={SANDBOX_SAMPLE_DL.expiryDate} />
                <View style={[styles.inlinePill, { backgroundColor: colors.warningSoft }]}>
                  <Clock size={12} color={colors.warningSoftText} strokeWidth={2.4} />
                  <Text style={[theme.typography.micro, styles.pillText, { color: colors.warningSoftText }]}>
                    {t('d6b_statusPendingAdmin')}
                  </Text>
                </View>
              </View>
            </View>

            <PrimaryButton title={t('digiSandboxAutoFillBtn')} onPress={handleApplyAutoFill} fullWidth />
          </View>
        )}

        <PrimaryButton
          title={t('close')}
          onPress={resetAndClose}
          variant="ghost"
          fullWidth
          style={styles.closeBtn}
        />
      </SheetScrollView>
    </BottomSheetModal>
  );
};

const ResultRow: React.FC<{ label: string; value: string }> = ({ label, value }) => {
  const { colors } = useAppTheme();
  return (
    <View style={styles.resultRow}>
      <Text style={[theme.typography.small, styles.flexText, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <Text
        style={[theme.typography.label, theme.tabularNums, styles.resultValue, { color: colors.textPrimary }]}
      >
        {value}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  flexText: { flex: 1, minWidth: 0 },
  pillRow: { flexDirection: 'row', marginTop: theme.spacing.md },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
  },
  pillText: { flexShrink: 1 },
  badgeNote: { marginTop: theme.spacing.xs },
  track: {
    height: 6,
    borderRadius: theme.radii.pill,
    overflow: 'hidden',
    marginVertical: theme.spacing.md,
  },
  fill: { height: '100%', borderRadius: theme.radii.pill },
  body: { marginBottom: theme.spacing.md },
  codeBox: {
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  codeGap: { marginTop: theme.spacing.sm },
  codeVal: { fontSize: 12, lineHeight: 17, marginTop: theme.spacing.xxs },
  inlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs + 1,
    borderRadius: theme.radii.pill,
    marginTop: theme.spacing.sm,
    maxWidth: '100%',
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1.5,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    minHeight: theme.minTouch,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm + 2,
    flexShrink: 0,
  },
  errorBox: {
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm + 2,
    marginBottom: theme.spacing.md,
  },
  resultCard: {
    borderRadius: theme.radii.lg,
    padding: theme.spacing.sm + 2,
    marginBottom: theme.spacing.md,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  resultBody: {
    borderRadius: theme.radii.md,
    borderWidth: 1,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  resultValue: { flexShrink: 0, maxWidth: '60%', textAlign: 'right' },
  closeBtn: { marginTop: theme.spacing.sm },
});
