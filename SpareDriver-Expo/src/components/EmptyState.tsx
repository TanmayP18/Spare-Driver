import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { CloudOff, LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { AppText as Text } from './AppText';
import { IconBadge, IconBadgeTone, resolveTone } from './IconBadge';
import { PrimaryButton, PrimaryButtonVariant } from './PrimaryButton';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  body?: string;
  tone?: IconBadgeTone;
  /** The one next step. */
  actionLabel?: string;
  actionIcon?: LucideIcon;
  actionVariant?: PrimaryButtonVariant;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Friendly placeholder for a list with nothing in it: framed icon, what belongs here, one next step. */
export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  body,
  tone = 'primary',
  actionLabel,
  actionIcon,
  actionVariant = 'primary',
  onAction,
  style,
  testID,
}) => {
  const { colors } = useAppTheme();
  const { bg } = resolveTone(colors, tone, false);
  return (
    <View style={[styles.wrap, style]} testID={testID}>
      <View style={[styles.frame, { backgroundColor: bg, borderColor: colors.borderSubtle }]}>
        <IconBadge icon={icon} tone={tone} size="lg" solid shape="circle" />
      </View>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      {body ? <Text style={[styles.body, { color: colors.textSecondary }]}>{body}</Text> : null}
      {actionLabel && onAction ? (
        <PrimaryButton
          title={actionLabel}
          icon={actionIcon}
          variant={actionVariant}
          onPress={onAction}
          style={styles.action}
          testID={testID ? `${testID}-action` : undefined}
        />
      ) : null}
    </View>
  );
};

/** Shown when a list could not be read, so a failed load is never mistaken for an empty list. */
export const LoadFailedState: React.FC<{ onRetry: () => void; style?: StyleProp<ViewStyle> }> = ({ onRetry, style }) => {
  const { t } = useLanguage();
  return (
    <EmptyState
      icon={CloudOff}
      tone="neutral"
      title={t('s1LoadFailedTitle')}
      body={t('phLoadFailed')}
      actionLabel={t('uxRetry')}
      actionVariant="outline"
      onAction={onRetry}
      style={style}
      testID="load-failed"
    />
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xl,
  },
  frame: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...theme.typography.heading, textAlign: 'center', marginTop: theme.spacing.md },
  body: { ...theme.typography.bodyMd, textAlign: 'center', marginTop: theme.spacing.xs, maxWidth: 340 },
  action: { marginTop: theme.spacing.lg },
});
