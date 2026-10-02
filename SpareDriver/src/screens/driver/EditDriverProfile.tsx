import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { DriverService } from '../../services/driverService';

export const EditDriverProfile = ({ route, navigation }: any) => {
  const { profile } = route.params;
  const [name, setName] = useState(profile.name);
  const [about, setAbout] = useState(profile.about);
  const [experience, setExperience] = useState(profile.experienceYears.toString());
  const [rate, setRate] = useState(profile.indicativeRate.toString());
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await DriverService.updateProfile(profile.id, {
      name,
      about,
      experienceYears: parseInt(experience),
      indicativeRate: parseInt(rate)
    });
    setSaving(false);
    Alert.alert("Success", "Profile updated successfully.", [{ text: "OK", onPress: () => navigation.goBack() }]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <FormInput label="Full Name" value={name} onChangeText={setName} />
      <FormInput label="Experience (Years)" value={experience} onChangeText={setExperience} keyboardType="numeric" />
      <FormInput label="Base Rate (₹/hr)" value={rate} onChangeText={setRate} keyboardType="numeric" />
      <FormInput label="About Me" value={about} onChangeText={setAbout} multiline style={{ height: 100, textAlignVertical: 'top' }} />

      <PrimaryButton title={saving ? "Saving..." : "Save Changes"} onPress={handleSave} disabled={saving} style={styles.btn} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.lg },
  btn: { marginTop: theme.spacing.xl }
});
