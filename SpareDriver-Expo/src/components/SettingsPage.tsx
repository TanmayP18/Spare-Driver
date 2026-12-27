import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { AppText as Text } from './AppText';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from './KeyboardAwareScrollView';
import { PrimaryButton } from './PrimaryButton';

/** Scrolling body shared by the screens opened from a profile or settings hub. */
export const SettingsPage: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingContainer style={[styles.flex, { backgroundColor: colors.background }]}>
      <KeyboardAwareScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + theme.spacing.xl }]}
      >
        {children}
      </KeyboardAwareScrollView>
    </KeyboardAvoidingContainer>
  );
};

/** Loads once per visit. Data that failed to load is never editable, so a save cannot overwrite it. */
export function useLoaded<T>(load: (uid: string) => Promise<T | null>) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const uid = getAuth().currentUser?.uid;

  const reload = useCallback(async () => {
    setFailed(false);
    try {
      const result = uid ? await load(uid) : null;
      setData(result);
      setFailed(!result);
    } catch (e) {
      console.warn('Settings not loaded:', e);
      setFailed(true);
    }
    // `load` is a module-level function, so only the account can change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { uid, data, setData, failed, reload };
}

export const LoadState: React.FC<{ failed: boolean; onRetry: () => void }> = ({ failed, onRetry }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  if (!failed) return <ActivityIndicator color={colors.primary} style={styles.state} />;
  return (
    <View style={styles.state}>
      <Text style={[styles.stateText, { color: colors.textSecondary }]}>{t('phLoadFailed')}</Text>
      <PrimaryButton title={t('uxRetry')} variant="outline" size="sm" onPress={onRetry} />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: theme.spacing.md },
  state: { alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.xxl },
  stateText: { ...theme.typography.bodyMd, textAlign: 'center' },
});
