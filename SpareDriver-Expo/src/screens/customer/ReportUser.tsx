import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ReportService } from '../../services/reportService';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

const CATEGORIES: { id: 'misconduct' | 'incorrect_info' | 'unprofessional' | 'other'; labelKey: string }[] = [
  { id: 'misconduct', labelKey: 'catMisconduct' },
  { id: 'incorrect_info', labelKey: 'catIncorrectInfo' },
  { id: 'unprofessional', labelKey: 'catUnprofessional' },
  { id: 'other', labelKey: 'catOther' },
];

export const ReportUser = ({ route, navigation }: any) => {
  const { reportedUserId } = route.params;
  const [selectedCategory, setSelectedCategory] = useState<'misconduct' | 'incorrect_info' | 'unprofessional' | 'other' | null>(null);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const handleSubmit = async () => {
    if (!selectedCategory) {
      setError(t('selectReasonError'));
      return;
    }
    setSubmitting(true);
    try {
      await ReportService.submitReport({
        reportedUserId,
        category: selectedCategory,
        description
      });
      Alert.alert(
        t('success') || 'Report Submitted',
        t('reportSubmittedSuccess'),
        [{ text: t('ok') || 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (e: any) {
      Alert.alert(t('error') || 'Error', t('reportSubmitError'));
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{t('reportUser')}</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {t('reportConfidential')}
      </Text>

      <View style={styles.categories}>
        {CATEGORIES.map(cat => (
          <TouchableOpacity 
            key={cat.id} 
            style={[
              styles.chip,
              { borderColor: colors.border },
              selectedCategory === cat.id && [styles.chipActive, { backgroundColor: colors.primary, borderColor: colors.primary }]
            ]}
            onPress={() => { setSelectedCategory(cat.id); setError(''); }}
          >
            <Text style={[styles.chipText, { color: colors.textSecondary }, selectedCategory === cat.id && styles.chipTextActive]}>
              {t(cat.labelKey)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}

      <FormInput
        label={t('descriptionOptional')}
        placeholder={t('provideDetails')}
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={4}
        containerStyle={{ marginTop: theme.spacing.lg }}
        style={{ height: 100, textAlignVertical: 'top' }}
      />

      <PrimaryButton 
        title={submitting ? t('loading') : t('submitReport')} 
        onPress={handleSubmit} 
        disabled={submitting} 
        style={[styles.btn, { backgroundColor: colors.danger }]}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.lg },
  title: { fontSize: 24, fontWeight: 'bold' },
  subtitle: { marginTop: 8, marginBottom: theme.spacing.xl, fontSize: 13 },
  categories: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 8, marginRight: 8, marginBottom: 8 },
  chipActive: {},
  chipText: { fontSize: 13 },
  chipTextActive: { color: '#FFFFFF', fontWeight: 'bold' },
  errorText: { marginTop: 8 },
  btn: { marginTop: theme.spacing.xl },
});