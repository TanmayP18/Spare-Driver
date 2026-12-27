import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { AppText as Text } from './AppText';
import { Heart } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';

interface PreferredDriverHeartProps {
  saved: boolean;
  onPress: () => void;
  disabled?: boolean;
  compact?: boolean;
  testID?: string;
}

export const PreferredDriverHeart: React.FC<PreferredDriverHeartProps> = ({
  saved,
  onPress,
  disabled = false,
  compact = false,
  testID,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={saved ? t('prefDriverSavedA11y') : t('prefDriverSaveA11y')}
      style={[
        compact ? styles.btnCompact : styles.btn,
        {
          backgroundColor: saved ? colors.dangerSoft : colors.surfaceTinted,
          borderColor: saved ? colors.danger : colors.border,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <Heart
        size={compact ? 16 : 18}
        color={saved ? colors.danger : colors.textSecondary}
        fill={saved ? colors.danger : 'transparent'}
      />
      {!compact && (
        <Text
          style={[
            styles.label,
            { color: saved ? colors.dangerSoftText : colors.textPrimary },
          ]}
        >
          {saved ? t('prefDriverSavedLabel') : t('prefDriverSaveLabel')}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
  },
  btnCompact: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { ...theme.typography.small, fontWeight: '600' },
});
