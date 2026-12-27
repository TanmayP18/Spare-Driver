import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { UserRound } from 'lucide-react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { CustomerService } from '../../services/customerService';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const EditCustomerProfile = ({ route, navigation }: any) => {
  const { profile } = route.params;
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [saving, setSaving] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const isFormValid = name.trim() !== '' && phone.trim() !== '';

  const handleSave = async () => {
    if (!isFormValid) return;

    setSaving(true);
    try {
      const uid = getAuth().currentUser?.uid;
      if (!uid) throw new Error(t('notAuthenticatedError'));

      await CustomerService.updateCustomerProfile(uid, {
        name: name.trim(),
        phone: phone.trim()
      });

      appAlert(t('success') || "Success", t('profileUpdatedSuccess'), [
        { text: t('ok') || "OK", onPress: () => navigation.goBack() }
      ], { variant: 'success' });
    } catch (e: any) {
      appAlert(t('error') || "Error", t('profileUpdateError'), undefined, { variant: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingContainer
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + theme.spacing.xl }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerRow}>
          <IconBadge icon={UserRound} tone="primary" size="lg" />
          <Text style={[styles.title, { color: colors.textPrimary }]}>{t('editProfile')}</Text>
        </View>

        <AppCard variant="elevated" padding="md">
          <FormInput
            label={t('fullName')}
            value={name}
            onChangeText={setName}
            placeholder={t('exampleNamePlaceholder')}
          />

          <FormInput
            label={t('mobileNumber')}
            prefix="+91"
            placeholder="9876543210"
            value={phone.replace(/^\+91/, '')}
            onChangeText={(text) => setPhone(text.replace(/[^0-9]/g, ''))}
            keyboardType="phone-pad"
            maxLength={10}
          />

          <FormInput
            label={t('emailReadOnly')}
            value={profile.email}
            onChangeText={() => {}}
            editable={false}
          />
        </AppCard>

        <PrimaryButton
          title={saving ? t('saving') : t('saveChanges')}
          onPress={handleSave}
          disabled={!isFormValid || saving}
          loading={saving}
          fullWidth
          style={styles.saveBtn}
        />
      </KeyboardAwareScrollView>
    </KeyboardAvoidingContainer>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  title: { ...theme.typography.title, flex: 1 },
  saveBtn: { marginTop: theme.spacing.xl },
});
