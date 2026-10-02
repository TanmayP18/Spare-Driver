import React from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { theme } from '../../theme';
import { Avatar } from '../../components/Avatar';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService } from '../../services/authService';

export const CustomerProfile = ({ navigation }: any) => {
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
            // Reset the Root stack so back button doesn't work
            navigation.getParent('root')?.reset({
              index: 0,
              routes: [{ name: 'RoleSelection' }],
            });
          }
        }
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Avatar initials="JD" size={80} />
        <Text style={styles.name}>John Doe</Text>
        <Text style={styles.phone}>+91 98765 43210</Text>
      </View>

      <BaseCard style={styles.statsCard}>
        <Text style={styles.sectionTitle}>Booking Statistics</Text>
        <View style={styles.row}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>12</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>11</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>1</Text>
            <Text style={styles.statLabel}>Cancelled</Text>
          </View>
        </View>
      </BaseCard>

      <BaseCard>
        <Text style={styles.sectionTitle}>Reliability Summary</Text>
        <Text style={styles.bodyText}>Excellent cancellation ratio. Account is in good standing.</Text>
      </BaseCard>

      <PrimaryButton title="Edit Profile" onPress={() => {}} style={styles.editBtn} />
      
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
