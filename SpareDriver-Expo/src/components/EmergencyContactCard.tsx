import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { getAuth } from '@react-native-firebase/auth';
import { PhoneCall, Trash2 } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { UserPrivateService } from '../services/userPrivateService';
import { theme } from '../theme';
import { EmergencyContact } from '../types';
import { appAlert } from '../utils/appDialog';
import { formatIndianPhone } from '../utils/safetyShareUtils';
import { MAX_EMERGENCY_NAME_LENGTH, validateEmergencyContact } from '../utils/safetySuiteUtils';
import { AppCard } from './AppCard';
import { BottomSheetModal } from './BottomSheetModal';
import { FormInput } from './FormInput';
import { IconBadge } from './IconBadge';
import { SheetScrollView } from './KeyboardAwareScrollView';
import { PrimaryButton } from './PrimaryButton';

/** Profile card for the one contact offered for a one-tap trip share when a trip starts. */
export const EmergencyContactCard: React.FC = () => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [contact, setContact] = useState<EmergencyContact | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errorKey, setErrorKey] = useState<'ecErrName' | 'ecErrPhone' | null>(null);
  const [saving, setSaving] = useState(false);
  const uid = getAuth().currentUser?.uid;

  useEffect(() => {
    if (!uid) return undefined;
    let active = true;
    setLoadFailed(false);
    UserPrivateService.getEmergencyContact(uid)
      .then(saved => {
        if (!active) return;
        setContact(saved);
        setLoaded(true);
      })
      .catch(() => {
        // Editing stays off: saving now could overwrite a contact that simply did not load.
        if (active) setLoadFailed(true);
      });
    return () => {
      active = false;
    };
  }, [uid, attempt]);

  const openEditor = () => {
    setName(contact?.name || '');
    setPhone(contact?.phone || '');
    setErrorKey(null);
    setEditing(true);
  };

  const persist = async (next: EmergencyContact | null) => {
    if (!uid || saving) return;
    setSaving(true);
    try {
      await UserPrivateService.saveEmergencyContact(uid, next);
      setContact(next);
      setLoaded(true);
      setEditing(false);
    } catch {
      appAlert(t('error'), t('ecSaveFailed'), undefined, { variant: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    const check = validateEmergencyContact(name, phone);
    if (!check.ok) {
      setErrorKey(check.errorKey);
      return;
    }
    persist({ ...check.contact, updatedAt: new Date().toISOString() });
  };

  const handleRemove = () => {
    appAlert(
      t('ecRemoveTitle'),
      t('ecRemoveBody'),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('ecRemoveBtn'), style: 'destructive', onPress: () => persist(null) },
      ],
      { variant: 'danger' },
    );
  };

  return (
    <>
      <AppCard variant="elevated" padding="md" testID="emergency-contact-card">
        <View style={styles.header}>
          <IconBadge icon={PhoneCall} tone="danger" size="md" />
          <View style={styles.flex}>
            <Text style={[theme.typography.subheading, { color: colors.textPrimary }]}>{t('ecTitle')}</Text>
            <Text style={[theme.typography.small, { color: colors.textSecondary }]}>
              {contact ? `${contact.name} · ${formatIndianPhone(contact.phone)}` : t(loadFailed ? 'phLoadFailed' : 'ecSubtitle')}
            </Text>
          </View>
        </View>
        <View style={styles.actions}>
          <PrimaryButton
            title={t(loadFailed ? 'uxRetry' : contact ? 'ecEditBtn' : 'ecAddBtn')}
            variant="outline"
            size="sm"
            onPress={loadFailed ? () => setAttempt((n) => n + 1) : openEditor}
            disabled={(!loaded && !loadFailed) || saving}
            fullWidth
            style={styles.flex}
            testID="emergency-contact-edit"
          />
          {contact ? (
            <PrimaryButton
              title={t('ecRemoveBtn')}
              variant="ghost"
              size="sm"
              icon={Trash2}
              onPress={handleRemove}
              disabled={saving}
              fullWidth
              style={styles.flex}
              testID="emergency-contact-remove"
            />
          ) : null}
        </View>
      </AppCard>

      <BottomSheetModal
        visible={editing}
        onClose={() => setEditing(false)}
        title={t('ecTitle')}
        subtitle={t('ecSubtitle')}
      >
        <SheetScrollView>
          <FormInput
            label={t('ecNameLabel')}
            value={name}
            onChangeText={text => {
              setName(text);
              setErrorKey(null);
            }}
            maxLength={MAX_EMERGENCY_NAME_LENGTH}
            error={errorKey === 'ecErrName' ? t('ecErrName') : undefined}
            testID="emergency-contact-name"
          />
          <FormInput
            label={t('ecPhoneLabel')}
            prefix="+91"
            value={phone}
            onChangeText={text => {
              setPhone(text);
              setErrorKey(null);
            }}
            keyboardType="phone-pad"
            maxLength={16}
            error={errorKey === 'ecErrPhone' ? t('ecErrPhone') : undefined}
            testID="emergency-contact-phone"
          />
          <PrimaryButton
            title={t('ecSaveBtn')}
            onPress={handleSave}
            loading={saving}
            disabled={saving}
            fullWidth
            testID="emergency-contact-save"
          />
        </SheetScrollView>
      </BottomSheetModal>
    </>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  flex: { flex: 1 },
  actions: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md },
});
