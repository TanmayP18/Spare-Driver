import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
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

      Alert.alert(t('success') || "Success", t('profileUpdatedSuccess'), [
        { text: t('ok') || "OK", onPress: () => navigation.goBack() }
      ]);
    } catch (e: any) {
      Alert.alert(t('error') || "Error", t('profileUpdateError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{t('editProfile')}</Text>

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

      <PrimaryButton 
        title={saving ? t('saving') : t('saveChanges')} 
        onPress={handleSave} 
        disabled={!isFormValid || saving} 
        style={styles.saveBtn} 
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.lg },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: theme.spacing.xl },
  saveBtn: { marginTop: theme.spacing.xl }
});
