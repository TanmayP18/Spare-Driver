import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getAuth } from '@react-native-firebase/auth';
import { ShieldCheck, Trash2, UserCheck, UserPlus } from 'lucide-react-native';
import { BottomSheetModal } from './BottomSheetModal';
import { IconBadge } from './IconBadge';
import { PrimaryButton } from './PrimaryButton';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import {
  MAX_TRUSTED_CONTACTS,
  TRUSTED_CONTACT_RELATIONS,
  TrustedContact,
  TrustedContactRelation,
  addTrustedContact,
  formatIndianPhone,
  loadTrustedContacts,
  saveTrustedContacts,
} from '../utils/safetyShareUtils';

interface TrustedContactsModalProps {
  visible: boolean;
  onClose: () => void;
  /** Defaults to the signed-in Firebase user. */
  userId?: string;
  /** Called after every successful load/save with the current list. */
  onContactsChange?: (contacts: TrustedContact[]) => void;
}

export const TrustedContactsModal: React.FC<TrustedContactsModalProps> = ({
  visible,
  onClose,
  userId,
  onContactsChange,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const uid = userId || getAuth().currentUser?.uid || '';

  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState<TrustedContactRelation>('spouse');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !uid) {
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    setNotice(null);
    loadTrustedContacts(uid)
      .then(list => {
        if (!cancelled) {
          setContacts(list);
          onContactsChange?.(list);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, uid]);

  const persist = useCallback(
    async (next: TrustedContact[]) => {
      setSaving(true);
      const result = await saveTrustedContacts(uid, next);
      setSaving(false);
      setContacts(result.contacts);
      onContactsChange?.(result.contacts);
      setNotice(result.synced ? null : t('safety_savedLocally'));
    },
    [uid, onContactsChange, t],
  );

  const handleAdd = useCallback(async () => {
    const result = addTrustedContact(contacts, { name, phone, relation });
    if (!result.ok) {
      const map: Record<typeof result.reason, string> = {
        limit: t('safety_limitReached', { max: MAX_TRUSTED_CONTACTS }),
        invalid_phone: t('safety_phoneInvalid'),
        invalid_name: t('safety_nameRequired'),
        duplicate: t('safety_duplicateContact'),
      };
      setError(map[result.reason]);
      return;
    }
    setError(null);
    await persist(result.contacts);
    setName('');
    setPhone('');
    setRelation('spouse');
  }, [contacts, name, phone, relation, persist, t]);

  const handleRemove = useCallback(
    (id: string) => {
      persist(contacts.filter(c => c.id !== id));
    },
    [contacts, persist],
  );

  const atLimit = contacts.length >= MAX_TRUSTED_CONTACTS;

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title={t('safety_trustedContactsTitle')}
      subtitle={t('safety_trustedContactsSubtitle', { max: MAX_TRUSTED_CONTACTS })}
      testID="trusted-contacts-modal"
    >
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
        >
          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : contacts.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.surfaceSunken }]}>
              <IconBadge icon={ShieldCheck} tone="primary" size="md" />
              <Text style={[theme.typography.body, styles.flex, { color: colors.textSecondary }]}>
                {t('safety_noContacts')}
              </Text>
            </View>
          ) : (
            <View style={styles.list}>
              {contacts.map((c, index) => (
                <View
                  key={c.id}
                  style={[
                    styles.contactRow,
                    { backgroundColor: colors.surfaceSunken, borderColor: colors.borderSubtle },
                  ]}
                >
                  <IconBadge
                    icon={index === 0 ? ShieldCheck : UserCheck}
                    tone={index === 0 ? 'primary' : 'success'}
                    size="md"
                  />
                  <View style={styles.flex}>
                    <View style={styles.nameLine}>
                      <Text
                        style={[theme.typography.subheading, styles.shrink, { color: colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {c.name}
                      </Text>
                      <View style={[styles.pill, { backgroundColor: colors.primarySoft }]}>
                        <Text style={[theme.typography.caption, { color: colors.primarySoftText }]}>
                          {t(`safety_relation_${c.relation}`)}
                        </Text>
                      </View>
                    </View>
                    <Text style={[theme.typography.small, { color: colors.textSecondary }]}>
                      {formatIndianPhone(c.phone)}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => handleRemove(c.id)}
                    disabled={saving}
                    hitSlop={theme.hitSlop}
                    accessibilityRole="button"
                    accessibilityLabel={t('safety_removeContactA11y', { name: c.name })}
                    style={({ pressed }) => [
                      styles.removeBtn,
                      { backgroundColor: pressed ? colors.dangerSoft : 'transparent' },
                    ]}
                  >
                    <Trash2 size={20} color={colors.danger} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          {notice ? (
            <Text style={[theme.typography.small, { color: colors.textSecondary }]}>{notice}</Text>
          ) : null}

          {atLimit ? (
            <View style={[styles.limitCard, { backgroundColor: colors.successSoft }]}>
              <ShieldCheck size={18} color={colors.successSoftText} />
              <Text style={[theme.typography.small, styles.flex, { color: colors.successSoftText }]}>
                {t('safety_limitReached', { max: MAX_TRUSTED_CONTACTS })}
              </Text>
            </View>
          ) : (
            <View style={styles.form}>
              <Text style={[theme.typography.label, { color: colors.textPrimary }]}>
                {t('safety_addContactHeading')}
              </Text>

              <Text style={[theme.typography.small, { color: colors.textSecondary }]}>
                {t('safety_nameLabel')}
              </Text>
              <TextInput
                value={name}
                onChangeText={v => {
                  setName(v);
                  setError(null);
                }}
                placeholder={t('safety_namePlaceholder')}
                placeholderTextColor={colors.textMuted}
                maxLength={60}
                style={[
                  styles.input,
                  theme.typography.body,
                  {
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
                accessibilityLabel={t('safety_nameLabel')}
              />

              <Text style={[theme.typography.small, { color: colors.textSecondary }]}>
                {t('safety_relationLabel')}
              </Text>
              <View style={styles.chips}>
                {TRUSTED_CONTACT_RELATIONS.map(r => {
                  const active = r === relation;
                  return (
                    <Pressable
                      key={r}
                      onPress={() => setRelation(r)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.primary : colors.surfaceSunken,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          theme.typography.label,
                          { color: active ? colors.textOnPrimary : colors.textSecondary },
                        ]}
                      >
                        {t(`safety_relation_${r}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[theme.typography.small, { color: colors.textSecondary }]}>
                {t('safety_phoneLabel')}
              </Text>
              <View
                style={[
                  styles.phoneWrap,
                  {
                    backgroundColor: colors.inputBackground,
                    borderColor: error ? colors.danger : colors.border,
                  },
                ]}
              >
                <Text style={[theme.typography.bodyMd, { color: colors.textSecondary }]}>+91</Text>
                <View style={[styles.phoneDivider, { backgroundColor: colors.border }]} />
                <TextInput
                  value={phone}
                  onChangeText={v => {
                    setPhone(v.replace(/[^\d]/g, '').slice(0, 10));
                    setError(null);
                  }}
                  placeholder={t('safety_phonePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  keyboardType="phone-pad"
                  maxLength={10}
                  style={[styles.phoneInput, theme.typography.body, { color: colors.textPrimary }]}
                  accessibilityLabel={t('safety_phoneLabel')}
                />
              </View>
              {error ? (
                <Text style={[theme.typography.small, { color: colors.danger }]}>{error}</Text>
              ) : null}

              <PrimaryButton
                title={t('safety_saveContact')}
                onPress={handleAdd}
                icon={UserPlus}
                loading={saving}
                disabled={saving || !name.trim() || phone.length !== 10}
                fullWidth
                testID="trusted-contacts-save"
              />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  scroll: { gap: theme.spacing.md, paddingBottom: theme.spacing.sm },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  loadingRow: { paddingVertical: theme.spacing.lg, alignItems: 'center' },
  emptyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radii.lg,
  },
  list: { gap: theme.spacing.sm },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  pill: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: theme.radii.pill,
  },
  removeBtn: {
    width: theme.minTouch,
    height: theme.minTouch,
    borderRadius: theme.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  limitCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
  },
  form: { gap: theme.spacing.sm },
  input: {
    minHeight: theme.minTouch,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  chip: {
    minHeight: 36,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: theme.minTouch,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  phoneDivider: { width: 1, height: 24 },
  phoneInput: { flex: 1, paddingVertical: theme.spacing.sm },
});

export default TrustedContactsModal;
