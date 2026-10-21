import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { getAuth } from '@react-native-firebase/auth';
import { theme } from '../../theme';
import { DriverService } from '../../services/driverService';
import { DriverSummary } from '../../types';
import { Avatar } from '../../components/Avatar';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService } from '../../services/authService';
import { LanguageSelector } from '../../components/LanguageSelector';
import { ThemeSelector } from '../../components/ThemeSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';

export const DriverProfile = ({ navigation }: any) => {
  const [profile, setProfile] = useState<DriverSummary | null>(null);
  const { t } = useLanguage();
  const { colors, isDark } = useAppTheme();

  const handleLogout = () => {
    Alert.alert(
      t('logout'),
      'Are you sure you want to logout?',
      [
        { text: t('cancel'), style: 'cancel' },
        { 
          text: t('logout'), 
          style: 'destructive',
          onPress: async () => {
            await AuthService.logout();
          }
        }
      ]
    );
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', async () => {
      const auth = getAuth();
      const uid = auth.currentUser?.uid;
      if (uid) {
        const activeProfile = await DriverService.getDriverById(uid);
        if (activeProfile) setProfile(activeProfile);
      }
    });
    return unsub;
  }, [navigation]);

  if (!profile) return null;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <BaseCard style={styles.header}>
        <Avatar initials={profile.initials} size={80} />
        <Text style={[styles.name, { color: colors.textPrimary }]}>{profile.name}</Text>
        <Text style={[styles.reputation, { color: colors.textSecondary }]}>
          {t('reputation')}: {profile.reputationScore || 98} / Level {profile.level || 4}
        </Text>
      </BaseCard>

      {/* PREFERENCES: LANGUAGE & THEME */}
      <BaseCard>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('language')}</Text>
        <LanguageSelector />
      </BaseCard>

      <BaseCard>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('theme')}</Text>
        <ThemeSelector />
      </BaseCard>

      <View style={styles.menu}>
        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}
          onPress={() => navigation.navigate('EditDriverProfile', { profile })}
        >
          <Text style={[styles.menuText, { color: colors.textPrimary }]}>{t('editProfile')}</Text>
          <Text style={[styles.arrow, { color: colors.textSecondary }]}>→</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}
          onPress={() => navigation.navigate('ReputationXP')}
        >
          <Text style={[styles.menuText, { color: colors.textPrimary }]}>Reputation & XP</Text>
          <Text style={[styles.arrow, { color: colors.textSecondary }]}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}
          onPress={() => navigation.navigate('VerificationUI')}
        >
          <Text style={[styles.menuText, { color: colors.textPrimary }]}>Verification Hub</Text>
          <Text style={[styles.arrow, { color: colors.textSecondary }]}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}
          onPress={() => navigation.navigate('DriverReviews')}
        >
          <Text style={[styles.menuText, { color: colors.textPrimary }]}>Customer Reviews</Text>
          <Text style={[styles.arrow, { color: colors.textSecondary }]}>→</Text>
        </TouchableOpacity>
      </View>

      <PrimaryButton 
        title={t('logout')} 
        onPress={handleLogout} 
        style={styles.logoutBtn} 
        textStyle={styles.logoutBtnText} 
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  header: { alignItems: 'center', paddingVertical: theme.spacing.xl, marginBottom: theme.spacing.md },
  name: { fontSize: 24, fontWeight: 'bold', marginTop: theme.spacing.md },
  reputation: { fontSize: 14, marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: theme.spacing.sm },
  menu: { marginBottom: theme.spacing.lg, borderRadius: 12, overflow: 'hidden' },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
  },
  menuText: { fontSize: 16, fontWeight: '500' },
  arrow: { fontSize: 18 },
  logoutBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.colors.danger },
  logoutBtnText: { color: theme.colors.danger }
});
