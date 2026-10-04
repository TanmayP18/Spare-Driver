import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ReportService } from '../../services/reportService';

const CATEGORIES = ['Misconduct', 'Incorrect information', 'Unprofessional behaviour', 'Other'];

export const ReportUser = ({ route, navigation }: any) => {
  const { reportedUserId } = route.params;
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!selectedCategory) {
      setError('Please select a reason.');
      return;
    }
    setSubmitting(true);
    try {
      await ReportService.submitReport({
        reportedUserId,
        category: selectedCategory as any,
        description
      });
      Alert.alert(
        "Report Submitted",
        "Your report has been submitted successfully.",
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    } catch (e: any) {
      Alert.alert("Error", "Unable to submit report. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Report Issue</Text>
      <Text style={styles.subtitle}>This report is confidential and will not be shared with the driver.</Text>

      <View style={styles.categories}>
        {CATEGORIES.map(cat => (
          <TouchableOpacity 
            key={cat} 
            style={[styles.chip, selectedCategory === cat && styles.chipActive]}
            onPress={() => { setSelectedCategory(cat); setError(''); }}
          >
            <Text style={[styles.chipText, selectedCategory === cat && styles.chipTextActive]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <FormInput
        label="Description (Optional)"
        placeholder="Provide additional details..."
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={4}
        containerStyle={{ marginTop: theme.spacing.lg }}
        style={{ height: 100, textAlignVertical: 'top' }}
      />

      <PrimaryButton 
        title={submitting ? "Submitting..." : "Submit Report"} 
        onPress={handleSubmit} 
        disabled={submitting} 
        style={styles.btn}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.lg },
  title: { fontSize: 24, fontWeight: 'bold', color: theme.colors.textPrimary },
  subtitle: { color: theme.colors.textSecondary, marginTop: 8, marginBottom: theme.spacing.xl, fontSize: 12 },
  categories: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { borderWidth: 1, borderColor: theme.colors.border, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 8, marginRight: 8, marginBottom: 8 },
  chipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  chipText: { color: theme.colors.textSecondary },
  chipTextActive: { color: theme.colors.surface, fontWeight: 'bold' },
  errorText: { color: theme.colors.danger, marginTop: 8 },
  btn: { marginTop: theme.spacing.xl, backgroundColor: theme.colors.danger }
});
