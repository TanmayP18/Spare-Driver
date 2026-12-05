import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { getAuth } from '@react-native-firebase/auth';
import { theme } from '../../theme';
import { DriverService } from '../../services/driverService';
import { BookingService } from '../../services/bookingService';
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
  const [metrics, setMetrics] = useState({
    totalTrips: 0,
    completedTrips: 0,
    activeTrips: 0,
    completionRate: 100,
  });
  const { t } = useLanguage();
  const { colors, isDark } = useAppTheme();

  const handleLogout = () => {
    Alert.alert(
      t('logout'),
      t('confirmLogout'),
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
        const [activeProfile, liveMetrics] = await Promise.all([
          DriverService.getDriverById(uid),
          BookingService.getDriverLiveMetrics(uid),
        ]);
        if (activeProfile) setProfile(activeProfile);
        if (liveMetrics) setMetrics(liveMetrics);
      }
    });
    return unsub;
  }, [navigation]);

  if (!profile) return null;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <BaseCard style={styles.header}>
        <Avatar initials={profile.initials} photoUrl={profile.photoUrl} size={80} />
        <Text style={[styles.name, { color: colors.textPrimary }]}>{profile.name}</Text>
        {(profile.baseLocation?.area || profile.serviceArea) && (
          <Text style={[styles.baseLocationText, { color: colors.primary }]}>
            {t('operatingBasePrefix')} {profile.baseLocation?.area || profile.serviceArea}
            {profile.baseLocation?.lat && profile.baseLocation?.lng ? ` ${t('gpsActiveParen')}` : ''}
          </Text>
        )}
        <Text style={[styles.reputation, { color: colors.textSecondary }]}>
          {t('reputation')}: {metrics.completionRate}% {t('reliability')}
        </Text>

        {/* LIVE METRICS SUMMARY ROW */}
        <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.primary }]}>{metrics.completedTrips}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('tripsCompleted') || 'Completed'}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.primary }]}>{metrics.activeTrips}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('activeTrips') || 'Active'}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.primary }]}>{profile.experienceYears} {t('yearsShort')}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('yearsOfExp')}</Text>
          </View>
        </View>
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
          <Text style={[styles.menuText, { color: colors.textPrimary }]}>{t('titleReputationXP')}</Text>
          <Text style={[styles.arrow, { color: colors.textSecondary }]}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}
          onPress={() => navigation.navigate('VerificationUI')}
        >
          <Text style={[styles.menuText, { color: colors.textPrimary }]}>{t('titleVerificationHub')}</Text>
          <Text style={[styles.arrow, { color: colors.textSecondary }]}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}
          onPress={() => navigation.navigate('DriverReviews')}
        >
          <Text style={[styles.menuText, { color: colors.textPrimary }]}>{t('titleCustomerReviews')}</Text>
          <Text style={[styles.arrow, { color: colors.textSecondary }]}>→</Text>
        </TouchableOpacity>
      </View>

      <PrimaryButton 
        title={t('logout')} 
        onPress={handleLogout} 
        style={[styles.logoutBtn, { borderColor: colors.danger }]} 
        textStyle={[styles.logoutBtnText, { color: colors.danger }]} 
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  header: { alignItems: 'center', paddingVertical: theme.spacing.xl, marginBottom: theme.spacing.md },
  name: { fontSize: 24, fontWeight: 'bold', marginTop: theme.spacing.md },
  baseLocationText: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  reputation: { fontSize: 14, marginTop: 4, marginBottom: theme.spacing.md },
  statsRow: { flexDirection: 'row', width: '100%', borderTopWidth: 1, paddingTop: theme.spacing.md },
  statBox: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: 'bold' },
  statLabel: { fontSize: 12, marginTop: 2 },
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
  logoutBtn: { backgroundColor: 'transparent', borderWidth: 1 },
  logoutBtnText: { fontWeight: 'bold' },
});
