import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { AppText as Text } from './AppText';
import { ShieldCheck } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';

interface InAppProtectionNoteProps {
  /** One quiet line, for use inside another card. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Reminds customers which safety features exist only for trips booked in the app. */
export const InAppProtectionNote: React.FC<InAppProtectionNoteProps> = ({ compact = false, style }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  if (compact) {
    return (
      <View style={[styles.row, style]}>
        <ShieldCheck size={14} color={colors.textSecondary} />
        <Text style={[styles.compact, { color: colors.textSecondary }]}>{t('protectReminderShort')}</Text>
      </View>
    );
  }
  return (
    <View style={[styles.row, styles.box, { backgroundColor: colors.infoSoft }, style]} testID="in-app-protection-note">
      <ShieldCheck size={18} color={colors.infoSoftText} />
      <View style={styles.flex}>
        <Text style={[styles.title, { color: colors.infoSoftText }]}>{t('protectReminderTitle')}</Text>
        <Text style={[styles.body, { color: colors.infoSoftText }]}>{t('protectReminderBody')}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  box: { padding: theme.spacing.md, borderRadius: theme.radii.md },
  flex: { flex: 1 },
  title: { ...theme.typography.label },
  body: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  compact: { ...theme.typography.micro, fontWeight: '500', flex: 1 },
});
