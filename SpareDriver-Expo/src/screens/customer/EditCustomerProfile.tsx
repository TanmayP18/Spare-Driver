import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { CustomerService } from '../../services/customerService';
import { getAuth } from '@react-native-firebase/auth';

export const EditCustomerProfile = ({ route, navigation }: any) => {
  const { profile } = route.params;
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [saving, setSaving] = useState(false);

  const isFormValid = name.trim() !== '' && phone.trim() !== '';

  const handleSave = async () => {
    if (!isFormValid) return;

    setSaving(true);
    try {
      const uid = getAuth().currentUser?.uid;
      if (!uid) throw new Error("Not authenticated");

      await CustomerService.updateCustomerProfile(uid, {
        name: name.trim(),
        phone: phone.trim()
      });

      Alert.alert("Success", "Profile updated successfully.", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
    } catch (e: any) {
      Alert.alert("Error", "Unable to update profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Edit Profile</Text>

      <FormInput 
        label="Full Name" 
        value={name} 
        onChangeText={setName} 
        placeholder="John Doe" 
      />

      <FormInput 
        label="Mobile Number"
        prefix="+91"
        placeholder="9876543210"
        value={phone.replace(/^\+91/, '')} 
        onChangeText={(t) => setPhone(t.replace(/[^0-9]/g, ''))} 
        keyboardType="phone-pad"
        maxLength={10}
      />

      <FormInput 
        label="Email (Read Only)" 
        value={profile.email} 
        onChangeText={() => {}} 
        editable={false} 
      />

      <PrimaryButton 
        title={saving ? "Saving..." : "Save Changes"} 
        onPress={handleSave} 
        disabled={!isFormValid || saving} 
        style={styles.saveBtn} 
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.lg },
  title: { fontSize: 24, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: theme.spacing.xl },
  saveBtn: { marginTop: theme.spacing.xl }
});
