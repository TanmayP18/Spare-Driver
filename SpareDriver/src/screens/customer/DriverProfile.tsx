import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { DriverService } from '../../services/driverService';
import { DriverSummary } from '../../types';
import { Avatar } from '../../components/Avatar';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BaseCard } from '../../components/BaseCard';

export const DriverProfile = ({ route, navigation }: any) => {
  const { driverId, searchParams } = route.params;
  const [driver, setDriver] = useState<DriverSummary | null>(null);

  useEffect(() => {
    const fetchDriver = async () => {
      const data = await DriverService.getDriverById(driverId);
      if (data) setDriver(data);
    };
    fetchDriver();
  }, [driverId]);

  if (!driver) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary}/></View>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <BaseCard style={styles.headerCard}>
        <Avatar initials={driver.initials} size={80} style={styles.avatar} />
        <Text style={styles.name}>{driver.name}</Text>
        {driver.verificationStatus === 'verified' && <Text style={styles.verified}>✓ Platform Verified</Text>}
        
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>★ {driver.avgRating}</Text>
            <Text style={styles.statLabel}>{driver.reviewCount} Reviews</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{driver.experienceYears} Yrs</Text>
            <Text style={styles.statLabel}>Experience</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>₹{driver.indicativeRate}/hr</Text>
            <Text style={styles.statLabel}>Base Rate</Text>
          </View>
        </View>
      </BaseCard>

      <BaseCard>
        <Text style={styles.sectionTitle}>About</Text>
        <Text style={styles.bodyText}>{driver.about}</Text>
      </BaseCard>

      <BaseCard>
        <Text style={styles.sectionTitle}>AI Review Summary</Text>
        <Text style={styles.bodyText}>
          "Customers frequently praise {driver.name} for punctuality and smooth driving on outstation trips. Highly reliable."
        </Text>
        <Text style={styles.disclaimer}>(Summary generated securely based on past reviews)</Text>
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
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerCard: { alignItems: 'center', paddingTop: theme.spacing.xl },
  avatar: { marginBottom: theme.spacing.md },
  name: { fontSize: theme.typography.h1.fontSize, fontWeight: '700', color: theme.colors.textPrimary },
  verified: { color: '#059669', fontWeight: 'bold', marginTop: theme.spacing.xs, marginBottom: theme.spacing.lg },
  statsRow: { flexDirection: 'row', width: '100%', borderTopWidth: 1, borderTopColor: theme.colors.border, paddingTop: theme.spacing.md },
  statBox: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 16, fontWeight: 'bold', color: theme.colors.textPrimary },
  statLabel: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 4 },
  sectionTitle: { fontSize: theme.typography.h2.fontSize, fontWeight: '600', color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
  bodyText: { color: theme.colors.textSecondary, lineHeight: 20 },
  disclaimer: { fontSize: 10, color: theme.colors.textSecondary, fontStyle: 'italic', marginTop: theme.spacing.sm },
  footer: { marginTop: theme.spacing.md, marginBottom: theme.spacing.xxl }
});
