import React, { useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { theme } from '../theme';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { DigiLockerSession } from '../types';
import { DigiLockerService, SANDBOX_SAMPLE_DL } from '../services/digilockerService';
import { PrimaryButton } from './PrimaryButton';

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
  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [consentChecked, setConsentChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<DigiLockerSession | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const oauthPreview = useMemo(
    () => DigiLockerService.buildSandboxAuthorizePreview(driverId || 'drv_demo'),
    [driverId, visible]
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
        true
      );
      setSession(created);
      onSessionCreated(created);
      setStep(3);
    } catch (e: any) {
      setErrorMsg(e?.message || t('digiSandboxFailedMsg'));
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

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={resetAndClose}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.topBanner}>
              <Text style={styles.topBannerText}>{t('digiSandboxPermanentBadge')}</Text>
            </View>

            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {t('digiSandboxModalTitle')}
            </Text>
            <Text style={[styles.stepIndicator, { color: colors.primary }]}>
              {t('digiSandboxStepCounter', { step })}
            </Text>

            {step === 1 && (
              <View>
                <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
                  {t('digiSandboxStep1Desc')}
                </Text>
                <View style={[styles.codeBox, { backgroundColor: isDark ? colors.surfaceVariant : '#F8FAFC', borderColor: colors.border }]}>
                  <Text style={[styles.codeLabel, { color: colors.textSecondary }]}>OAuth2 Authorize URL (Sandbox):</Text>
                  <Text style={[styles.codeVal, { color: colors.textPrimary }]} numberOfLines={3}>
                    {oauthPreview.authorizeUrl}
                  </Text>
                  <Text style={[styles.codeLabel, { color: colors.textSecondary, marginTop: 8 }]}>Scopes:</Text>
                  <Text style={[styles.codeVal, { color: '#059669' }]}>
                    {oauthPreview.scopes.join(', ')} (PKCE {oauthPreview.codeChallengeMethod} • NO Aadhaar)
                  </Text>
                </View>
                <PrimaryButton
                  title={t('digiSandboxContinueStep2Btn')}
                  onPress={() => setStep(2)}
                />
              </View>
            )}

            {step === 2 && (
              <View>
                <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
                  {t('digiSandboxStep2Desc')}
                </Text>
                <TouchableOpacity
                  style={[
                    styles.consentRow,
                    {
                      borderColor: consentChecked ? colors.primary : colors.border,
                      backgroundColor: isDark ? colors.surfaceVariant : '#F8FAFC',
                    },
                  ]}
                  onPress={() => setConsentChecked((v) => !v)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.checkbox,
                      {
                        borderColor: consentChecked ? colors.primary : colors.textSecondary,
                        backgroundColor: consentChecked ? colors.primary : 'transparent',
                      },
                    ]}
                  >
                    {consentChecked ? <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' }}>✓</Text> : null}
                  </View>
                  <Text style={[styles.consentText, { color: colors.textPrimary }]}>
                    {t('digiSandboxConsentCheckbox')}
                  </Text>
                </TouchableOpacity>

                {errorMsg ? <Text style={[styles.errorText, { color: colors.danger }]}>{errorMsg}</Text> : null}

                {loading ? (
                  <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 14 }} />
                ) : (
                  <PrimaryButton
                    title={t('digiSandboxFetchDlBtn')}
                    onPress={handleAuthorizeSandbox}
                    disabled={!consentChecked}
                    style={{ opacity: consentChecked ? 1 : 0.55 }}
                  />
                )}
              </View>
            )}

            {step === 3 && session && (
              <View>
                <Text style={[styles.bodyText, { color: '#059669', fontWeight: '600' }]}>
                  {t('digiSandboxStep3Success')}
                </Text>
                <View style={[styles.codeBox, { backgroundColor: isDark ? colors.surfaceVariant : '#ECFDF5', borderColor: '#10B981' }]}>
                  <Text style={[styles.codeVal, { color: colors.textPrimary }]}>
                    {t('digiSandboxSampleDlLabel')}: {SANDBOX_SAMPLE_DL.documentNumberMasked}
                  </Text>
                  <Text style={[styles.codeVal, { color: colors.textSecondary, marginTop: 4 }]}>
                    {t('dlVehicleClassesLabel')}: {SANDBOX_SAMPLE_DL.vehicleClasses.join(', ')}
                  </Text>
                  <Text style={[styles.codeVal, { color: colors.textSecondary, marginTop: 4 }]}>
                    {t('dlExpiryDateLabel')}: {SANDBOX_SAMPLE_DL.expiryDate}
                  </Text>
                  <Text style={[styles.codeVal, { color: '#D97706', marginTop: 6, fontWeight: '700' }]}>
                    Status: verified_pending_admin
                  </Text>
                </View>

                <PrimaryButton
                  title={t('digiSandboxAutoFillBtn')}
                  onPress={handleApplyAutoFill}
                  style={{ backgroundColor: '#059669' }}
                />
              </View>
            )}

            <TouchableOpacity onPress={resetAndClose} style={styles.closeBtn}>
              <Text style={[styles.closeBtnText, { color: colors.textSecondary }]}>{t('close')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    padding: theme.spacing.md,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: theme.spacing.lg,
    maxHeight: '85%',
  },
  topBanner: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginBottom: 12,
  },
  topBannerText: {
    color: '#92400E',
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  stepIndicator: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 10,
  },
  bodyText: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  codeBox: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
  },
  codeLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  codeVal: {
    fontSize: 12,
    marginTop: 2,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 2,
  },
  consentText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  errorText: {
    fontSize: 12,
    marginBottom: 10,
  },
  closeBtn: {
    marginTop: 12,
    alignItems: 'center',
    paddingVertical: 8,
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
