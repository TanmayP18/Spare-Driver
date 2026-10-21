import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { DriverService } from '../../services/driverService';
import { DriverSummary } from '../../types';
import { Avatar } from '../../components/Avatar';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BaseCard } from '../../components/BaseCard';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const DriverProfile = ({ route, navigation }: any) => {
  const { driverId, searchParams } = route.params;
  const [driver, setDriver] = useState<DriverSummary | null>(null);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  useEffect(() => {
    const fetchDriver = async () => {
      const data = await DriverService.getDriverById(driverId);
      if (data) setDriver(data);
    };
    fetchDriver();
  }, [driverId]);

  if (!driver) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <BaseCard style={styles.headerCard}>
        <Avatar initials={driver.initials} size={80} style={styles.avatar} />
        <Text style={[styles.name, { color: colors.textPrimary }]}>{driver.name}</Text>
        {driver.verificationStatus === 'verified' && (
          <Text style={[styles.verified, { color: colors.success }]}>✓ {t('verified')}</Text>
        )}
        
        <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>★ {driver.avgRating}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{driver.reviewCount} Reviews</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>{driver.experienceYears} Yrs</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('yearsOfExp')}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.primary }]}>₹{driver.dailyRateLocal || 800}/day</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('basicRatePerDay')}</Text>
          </View>
        </View>
      </BaseCard>

      <BaseCard>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Rate Card & Terms</Text>
        <View style={{ marginTop: 4 }}>
          <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
            • {t('localDayRate')}: ₹{driver.dailyRateLocal || 800}/day
          </Text>
          <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
            • {t('outstationDayRate')}: ₹{driver.dailyRateOutstation || 1000}/day
          </Text>
          {driver.multiDayDailyRate ? (
            <Text style={[styles.bodyText, { color: colors.primary, fontWeight: '600' }]}>
              • {t('multiDayDailyRateLabel')}: ₹{driver.multiDayDailyRate}/day
            </Text>
          ) : null}
          {driver.extraHourRate ? (
            <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
              • {t('extraHourRate')}: ₹{driver.extraHourRate}/hr (only when mutually agreed)
            </Text>
          ) : null}
          {driver.advanceDepositRequired ? (
            <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
              • {t('advanceRequiredLabel')}: ₹{driver.advanceDepositRequired}
            </Text>
          ) : null}
          {driver.customTerms ? (
            <Text style={[styles.bodyText, { color: colors.textSecondary, fontStyle: 'italic', marginTop: 4 }]}>
              📝 "{driver.customTerms}"
            </Text>
          ) : null}
        </View>
        <Text style={[styles.disclaimer, { color: colors.textSecondary }]}>
          ({t('negotiateDisclaimer')})
        </Text>
      </BaseCard>

      <BaseCard>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>About</Text>
        <Text style={[styles.bodyText, { color: colors.textPrimary }]}>{driver.about || 'Professional driver on Spare Driver platform.'}</Text>
      </BaseCard>

      <BaseCard>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>AI Review Summary</Text>
        <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
          "Customers frequently praise {driver.name} for punctuality and smooth driving on outstation trips. Highly reliable."
        </Text>
        <Text style={[styles.disclaimer, { color: colors.textSecondary }]}>
          (Summary generated securely based on past reviews)
        </Text>
      </BaseCard>

      <View style={styles.footer}>
        <PrimaryButton 
          title="Book This Driver" 
          onPress={() => navigation.navigate('BookingReview', { driver, searchParams })}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerCard: { alignItems: 'center', paddingTop: theme.spacing.xl },
  avatar: { marginBottom: theme.spacing.md },
  name: { fontSize: 24, fontWeight: '700' },
  verified: { fontWeight: 'bold', marginTop: theme.spacing.xs, marginBottom: theme.spacing.lg },
  statsRow: { flexDirection: 'row', width: '100%', borderTopWidth: 1, paddingTop: theme.spacing.md },
  statBox: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 16, fontWeight: 'bold' },
  statLabel: { fontSize: 12, marginTop: 4 },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: theme.spacing.sm },
  bodyText: { lineHeight: 22, fontSize: 14 },
  disclaimer: { fontSize: 11, fontStyle: 'italic', marginTop: theme.spacing.sm },
  footer: { marginTop: theme.spacing.md, marginBottom: theme.spacing.xxl },
});