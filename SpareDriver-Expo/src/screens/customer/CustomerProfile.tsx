import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { theme } from '../../theme';
import { Avatar } from '../../components/Avatar';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService } from '../../services/authService';
import { LanguageSelector } from '../../components/LanguageSelector';
import { ThemeSelector } from '../../components/ThemeSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';

import { getAuth } from '@react-native-firebase/auth';
import { CustomerService } from '../../services/customerService';
import { CustomerProfile as CustomerProfileType } from '../../types';

export const CustomerProfile = ({ navigation }: any) => {
  const [profile, setProfile] = useState<CustomerProfileType | null>(null);
  const { t } = useLanguage();
  const { colors } = useAppTheme();

  useEffect(() => {
    const fetchProfile = async () => {
      const auth = getAuth();
      const uid = auth.currentUser?.uid;
      if (uid) {
        const data = await CustomerService.getCustomerProfile(uid);
        if (data) setProfile(data);
      }
    };
    const unsub = navigation.addListener('focus', fetchProfile);
    fetchProfile();
    return unsub;
  }, [navigation]);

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

  const name = profile?.name || t('loading');
  const phone = profile?.phone || '';
  const email = profile?.email || '';
  const initials = profile?.name ? profile.name.substring(0, 2).toUpperCase() : '??';

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Avatar initials={initials} size={80} />
        <Text style={[styles.name, { color: colors.textPrimary }]}>{name}</Text>
        <Text style={[styles.phone, { color: colors.textSecondary }]}>{phone || email}</Text>
      </View>

      {/* PREFERENCES: LANGUAGE & THEME */}
      <BaseCard>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('language')}</Text>
        <LanguageSelector />
      </BaseCard>

      <BaseCard>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('theme')}</Text>
        <ThemeSelector />
      </BaseCard>

      <BaseCard style={styles.statsCard}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('bookingStatistics')}</Text>
        <View style={styles.row}>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.primary }]}>{profile?.completedTrips || 0}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('totalLabel')}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.primary }]}>{profile?.completedTrips || 0}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('completedLabel')}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.primary }]}>0</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('cancelledLabel')}</Text>
          </View>
        </View>
      </BaseCard>

      <BaseCard>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('reliabilitySummary')}</Text>
        <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
          {t('reliabilityGoodStanding')}
        </Text>
      </BaseCard>

      <PrimaryButton
        title={t('editProfile')}
        onPress={() => navigation.navigate('EditCustomerProfile', { profile })}
        style={styles.editBtn}
      />
      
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
  header: { alignItems: 'center', marginVertical: theme.spacing.lg },
  name: { fontSize: 22, fontWeight: 'bold', marginTop: theme.spacing.sm },
  phone: { fontSize: 14, marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: theme.spacing.sm },
  statsCard: { marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-around' },
  statBox: { alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: 'bold' },
  statLabel: { fontSize: 12, marginTop: 2 },
  bodyText: { fontSize: 14, lineHeight: 20 },
  editBtn: { marginBottom: theme.spacing.md },
  logoutBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.colors.danger },
  logoutBtnText: { color: theme.colors.danger }
});
