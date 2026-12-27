import React, { useState, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ShieldAlert, ShieldCheck, UserX, FileWarning, Frown, HelpCircle, CircleCheck, Circle } from 'lucide-react-native';
import { theme } from '../../theme';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { ReportService } from '../../services/reportService';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { createSubmitLock } from '../../utils/submitGuard';

const CATEGORIES: { id: 'misconduct' | 'incorrect_info' | 'unprofessional' | 'other'; labelKey: string; icon: any }[] = [
  { id: 'misconduct', labelKey: 'catMisconduct', icon: UserX },
  { id: 'incorrect_info', labelKey: 'catIncorrectInfo', icon: FileWarning },
  { id: 'unprofessional', labelKey: 'catUnprofessional', icon: Frown },
  { id: 'other', labelKey: 'catOther', icon: HelpCircle },
];

export const ReportUser = ({ route, navigation }: any) => {
  const { reportedUserId } = route.params;
  const [selectedCategory, setSelectedCategory] = useState<'misconduct' | 'incorrect_info' | 'unprofessional' | 'other' | null>(null);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(createSubmitLock()).current;
  const [error, setError] = useState('');

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const handleSubmit = async () => {
    if (!selectedCategory) {
      setError(t('selectReasonError'));
      return;
    }
    if (!submitLock.acquire()) return;
    setSubmitting(true);
    try {
      await ReportService.submitReport({
        reportedUserId,
        category: selectedCategory,
        description
      });
      appAlert(
        t('success') || 'Report Submitted',
        t('reportSubmittedSuccess'),
        [{ text: t('ok') || 'OK', onPress: () => navigation.goBack() }],
        { variant: 'success' }
      );
    } catch (e: any) {
      appAlert(t('error') || 'Error', t('reportSubmitError'), undefined, { variant: 'danger' });
      submitLock.release();
      setSubmitting(false);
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
        <AppCard variant="tinted" padding="md">
          <View style={styles.headerRow}>
            <IconBadge icon={ShieldAlert} tone="danger" size="lg" />
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>{t('reportUser')}</Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t('reportConfidential')}</Text>
            </View>
          </View>
        </AppCard>

        <View style={styles.categories}>
          {CATEGORIES.map(cat => {
            const isSelected = selectedCategory === cat.id;
            return (
              <AppCard
                key={cat.id}
                variant="outlined"
                padding="md"
                selected={isSelected}
                onPress={() => { setSelectedCategory(cat.id); setError(''); }}
                style={styles.reasonCard}
                accessibilityLabel={t(cat.labelKey as any)}
              >
                <View style={styles.reasonRow}>
                  <IconBadge icon={cat.icon} tone={isSelected ? 'danger' : 'neutral'} size="sm" />
                  <Text
                    style={[
                      isSelected ? styles.reasonTextActive : styles.reasonText,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {t(cat.labelKey as any)}
                  </Text>
                  {isSelected ? (
                    <CircleCheck size={22} color={colors.primary} strokeWidth={2.25} />
                  ) : (
                    <Circle size={22} color={colors.textMuted} strokeWidth={2} />
                  )}
                </View>
              </AppCard>
            );
          })}
        </View>
        {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}

        <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>{t('descriptionOptional')}</Text>
        <TextInput
          placeholder={t('provideDetails')}
          placeholderTextColor={colors.textMuted}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          style={[
            styles.detailsInput,
            { backgroundColor: colors.surfaceSunken, color: colors.textPrimary, borderColor: colors.borderSubtle },
          ]}
        />

        <View style={[styles.note, { backgroundColor: colors.successSoft }]}>
          <ShieldCheck size={18} color={colors.successSoftText} strokeWidth={2.25} />
          <Text style={[styles.noteText, { color: colors.successSoftText }]}>{t('c5b_reportReassurance')}</Text>
        </View>

        <PrimaryButton
          title={submitting ? t('loading') : t('submitReport')}
          onPress={handleSubmit}
          disabled={submitting}
          loading={submitting}
          variant="danger"
          fullWidth
          style={styles.btn}
        />
      </KeyboardAwareScrollView>
    </KeyboardAvoidingContainer>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  headerText: { flex: 1 },
  title: { ...theme.typography.heading },
  subtitle: { ...theme.typography.bodyMd, marginTop: theme.spacing.xxs },
  categories: { marginTop: theme.spacing.lg, gap: theme.spacing.sm },
  reasonCard: {},
  reasonRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  reasonText: { ...theme.typography.bodyLg, flex: 1 },
  reasonTextActive: { ...theme.typography.subheading, flex: 1 },
  errorText: { ...theme.typography.small, marginTop: theme.spacing.sm },
  fieldLabel: { ...theme.typography.label, marginTop: theme.spacing.lg, marginBottom: theme.spacing.sm },
  detailsInput: {
    ...theme.typography.bodyMd,
    minHeight: 110,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    marginTop: theme.spacing.lg,
  },
  noteText: { ...theme.typography.small, flex: 1 },
  btn: { marginTop: theme.spacing.lg },
});
