import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { RateCardService } from '../../services/rateCardService';
import { AdminStats, StandardRateCard } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService } from '../../services/authService';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatCurrency } from '../../utils/pricingUtils';

export const AdminHome = ({ navigation }: any) => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [rateCard, setRateCard] = useState<StandardRateCard | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const loadData = async () => {
    try {
      const [statsData, cardData] = await Promise.all([
        AdminService.getStatistics(),
        RateCardService.getRateCard(),
      ]);
      setStats(statsData);
      setRateCard(cardData);
    } catch (e) {
      console.warn('Error loading admin home data:', e);
    }
  };

  useEffect(() => {
    const unsub = navigation.addListener('focus', loadData);
    loadData();
    return unsub;
  }, [navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleLogout = () => {
    Alert.alert(t('logout'), t('confirmLogout'), [
      { text: t('cancel'), style: 'cancel' },
      { 
        text: t('logout'), 
        style: 'destructive', 
        onPress: async () => {
          await AuthService.logout();
        }
      }
    ]);
  };

  if (!stats) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('adminDashboard')}</Text>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={[styles.logoutText, { color: colors.danger }]}>{t('logout')}</Text>
        </TouchableOpacity>
      </View>

      {/* OVERVIEW STATS */}
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('overviewHeading')}</Text>
      <View style={styles.grid}>
        <BaseCard style={styles.gridItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{stats.totalUsers}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('totalUsersLabel')}</Text>
        </BaseCard>
        <BaseCard style={styles.gridItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{stats.activeBookings}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('activeTripsLabel')}</Text>
        </BaseCard>
        <BaseCard style={[styles.gridItem, stats.pendingVerifications > 0 && styles.warningBox]}>
          <Text style={[styles.statValue, stats.pendingVerifications > 0 ? styles.warningText : { color: colors.primary }]}>
            {stats.pendingVerifications}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('pendingVerificationsLabel')}</Text>
        </BaseCard>
        <BaseCard style={[styles.gridItem, stats.openReports > 0 && styles.dangerBox]}>
          <Text style={[styles.statValue, stats.openReports > 0 ? styles.dangerText : { color: colors.primary }]}>
            {stats.openReports}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('openReportsLabel')}</Text>
        </BaseCard>
      </View>

      {/* STANDARD RATE CARD PREVIEW */}
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('centralPlatformRates')}</Text>
      <BaseCard style={[styles.rateCardPreview, { backgroundColor: isDark ? colors.surface : '#F8FAFC', borderColor: colors.border }]}>
        <View style={styles.rateHeader}>
          <Text style={[styles.rateVersion, { color: colors.primary }]}>
            {t('standardRateCardVersion', { version: rateCard?.version || '1.0' })}
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('AdminRateCard')}>
            <Text style={[styles.editRatesLink, { color: colors.primary }]}>{t('editRatesLink')}</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.rateRow}>
          <Text style={[styles.rateItem, { color: colors.textSecondary }]}>
            {t('localShort')}: <Text style={{ color: colors.textPrimary, fontWeight: 'bold' }}>{formatCurrency(rateCard?.dailyRateLocal || 800)}{t('perDay')}</Text>
          </Text>
          <Text style={[styles.rateItem, { color: colors.textSecondary }]}>
            {t('outstationShort')}: <Text style={{ color: colors.textPrimary, fontWeight: 'bold' }}>{formatCurrency(rateCard?.dailyRateOutstation || 1000)}{t('perDay')}</Text>
          </Text>
        </View>
        <Text style={[styles.rateSub, { color: colors.textSecondary }]}>
          {t('rateSubSummary', {
            hours: rateCard?.standardDutyHours || 8,
            extra: formatCurrency(rateCard?.extraHourRate || 100),
            food: formatCurrency(rateCard?.foodAllowancePerDay || 500),
          })}
        </Text>
      </BaseCard>

      {/* QUICK ACTIONS */}
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('quickActions')}</Text>
      <PrimaryButton
        title={t('manageStandardRates')}
        onPress={() => navigation.navigate('AdminRateCard')}
        style={styles.btn}
      />
      <PrimaryButton
        title={t('reviewVerifications')}
        onPress={() => navigation.navigate('VerificationQueue')}
        style={styles.btn}
      />
      <PrimaryButton
        title={t('reviewReports')}
        onPress={() => navigation.navigate('ReportsList')}
        style={styles.btn}
      />
      <PrimaryButton
        title={t('manageUsers')}
        onPress={() => navigation.navigate('UserManagement')}
        style={styles.btn}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: 12, fontSize: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.lg },
  title: { fontSize: 24, fontWeight: 'bold' },
  logoutText: { fontWeight: 'bold' },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: theme.spacing.sm, marginTop: theme.spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  gridItem: { width: '47%', margin: '1.5%', padding: theme.spacing.md, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: 'bold' },
  statLabel: { fontSize: 12, marginTop: 4, textAlign: 'center' },
  warningBox: { borderColor: '#D97706', borderWidth: 1 },
  warningText: { color: '#D97706' },
  dangerBox: { borderColor: '#EF4444', borderWidth: 1 },
  dangerText: { color: '#EF4444' },
  rateCardPreview: { borderWidth: 1, marginBottom: theme.spacing.md, padding: theme.spacing.md },
  rateHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  rateVersion: { fontSize: 14, fontWeight: 'bold' },
  editRatesLink: { fontSize: 13, fontWeight: '600' },
  rateRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  rateItem: { fontSize: 13 },
  rateSub: { fontSize: 11, marginTop: 4 },
  btn: { marginBottom: theme.spacing.md }
});
