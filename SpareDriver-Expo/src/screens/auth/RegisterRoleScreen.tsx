import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { theme } from '../../theme';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Logo } from '../../components/Logo';
import { LanguageSelector } from '../../components/LanguageSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';

export const RegisterRoleScreen = ({ navigation }: any) => {
  const { t } = useLanguage();
  const { colors, isDark } = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.topBar}>
        <LanguageSelector compact />
      </View>

      <Logo size="large" style={styles.logo} />
      <Text style={[styles.title, { color: colors.textPrimary }]}>{t('joinSpareDriver')}</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t('howToUseApp')}</Text>

      <PrimaryButton 
        title={t('iNeedDriver')} 
        onPress={() => navigation.navigate('RegisterForm', { role: 'customer' })} 
        style={styles.btn} 
      />
      
      <PrimaryButton 
        title={t('iAmDriver')} 
        onPress={() => navigation.navigate('RegisterForm', { role: 'driver' })} 
        style={[
          styles.btnAlt,
          {
            backgroundColor: colors.surface,
            borderColor: colors.primary,
          },
        ]} 
        textStyle={{ color: colors.primary }}
      />

      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
        <Text style={[styles.backText, { color: colors.textSecondary }]}>{t('backToLogin')}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: theme.spacing.xl },
  topBar: { position: 'absolute', top: 50, right: 20 },
  logo: { marginBottom: theme.spacing.sm },
  title: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginBottom: theme.spacing.xs },
  subtitle: { textAlign: 'center', marginBottom: theme.spacing.xxl, fontSize: 14 },
  btn: { marginBottom: theme.spacing.md },
  btnAlt: { borderWidth: 1, marginBottom: theme.spacing.xl },
  backBtn: { alignItems: 'center' },
  backText: { fontWeight: '500', fontSize: 14 }
});
