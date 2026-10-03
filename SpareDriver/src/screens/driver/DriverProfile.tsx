import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { getAuth } from '@react-native-firebase/auth';
import { theme } from '../../theme';
import { DriverService } from '../../services/driverService';
import { DriverSummary } from '../../types';
import { Avatar } from '../../components/Avatar';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService } from '../../services/authService';
import { Alert } from 'react-native';

export const DriverProfile = ({ navigation }: any) => {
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
  const [profile, setProfile] = useState<DriverSummary | null>(null);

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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <BaseCard style={styles.header}>
        <Avatar initials={profile.initials} size={80} />
        <Text style={styles.name}>{profile.name}</Text>
        <Text style={styles.reputation}>Reputation Score: {profile.reputationScore || 98} / Level {profile.level || 4}</Text>
      </BaseCard>

      <View style={styles.menu}>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('EditDriverProfile', { profile })}>
          <Text style={styles.menuText}>Edit Profile</Text>
          <Text style={styles.arrow}>→</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('ReputationXP')}>
          <Text style={styles.menuText}>Reputation & XP</Text>
          <Text style={styles.arrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('VerificationUI')}>
          <Text style={styles.menuText}>Verification Hub</Text>
          <Text style={styles.arrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('DriverReviews')}>
          <Text style={styles.menuText}>Customer Reviews</Text>
          <Text style={styles.arrow}>→</Text>
        </TouchableOpacity>
      </View>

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
  header: { alignItems: 'center', paddingVertical: theme.spacing.xl, marginBottom: theme.spacing.xl },
  name: { fontSize: 24, fontWeight: 'bold', color: theme.colors.textPrimary, marginTop: theme.spacing.md },
  reputation: { color: '#D97706', fontWeight: 'bold', marginTop: 4 },
  menu: { backgroundColor: theme.colors.surface, borderRadius: theme.radii.standard, overflow: 'hidden' },
  menuItem: { flexDirection: 'row', justifyContent: 'space-between', padding: theme.spacing.md, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  menuText: { fontSize: 16, color: theme.colors.textPrimary, fontWeight: '500' },
  arrow: { color: theme.colors.textSecondary },
  logoutBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.colors.danger, marginTop: theme.spacing.xl },
  logoutBtnText: { color: theme.colors.danger }
});
