import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { theme } from '../../theme';
import { Avatar } from '../../components/Avatar';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService } from '../../services/authService';

import { getAuth } from '@react-native-firebase/auth';
import { CustomerService } from '../../services/customerService';
import { CustomerProfile as CustomerProfileType } from '../../types';

export const CustomerProfile = ({ navigation }: any) => {
  const [profile, setProfile] = useState<CustomerProfileType | null>(null);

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
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Logout", 
          style: "destructive",
          onPress: async () => {
            await AuthService.logout();
          }
        }
      ]
    );
  };

  const name = profile?.name || 'Loading...';
  const phone = profile?.phone || '';
  const email = profile?.email || '';
  const initials = name !== 'Loading...' ? name.substring(0, 2).toUpperCase() : '??';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Avatar initials={initials} size={80} />
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.phone}>{phone || email}</Text>
      </View>

      <BaseCard style={styles.statsCard}>
        <Text style={styles.sectionTitle}>Booking Statistics</Text>
        <View style={styles.row}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{profile?.completedTrips || 0}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{profile?.completedTrips || 0}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>0</Text>
            <Text style={styles.statLabel}>Cancelled</Text>
          </View>
        </View>
      </BaseCard>

      <BaseCard>
        <Text style={styles.sectionTitle}>Reliability Summary</Text>
        <Text style={styles.bodyText}>Excellent cancellation ratio. Account is in good standing.</Text>
      </BaseCard>

      <PrimaryButton title="Edit Profile" onPress={() => navigation.navigate('EditCustomerProfile', { profile })} style={styles.editBtn} />
      
      <PrimaryButton 
        title="Logout" 
        onPress={handleLogout} 
        style={styles.logoutBtn} 
        textStyle={styles.logoutBtnText} 
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md },
  header: { alignItems: 'center', marginVertical: theme.spacing.xl },
  name: { fontSize: 24, fontWeight: 'bold', color: theme.colors.textPrimary, marginTop: theme.spacing.md },
  phone: { color: theme.colors.textSecondary, marginTop: 4 },
  statsCard: { marginBottom: theme.spacing.md },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-around', marginTop: theme.spacing.sm },
  statBox: { alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: 'bold', color: theme.colors.primary },
  statLabel: { fontSize: 12, color: theme.colors.textSecondary },
  bodyText: { color: theme.colors.textSecondary },
  editBtn: { marginTop: theme.spacing.xl },
  logoutBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.colors.danger, marginTop: theme.spacing.md },
  logoutBtnText: { color: theme.colors.danger }
});
