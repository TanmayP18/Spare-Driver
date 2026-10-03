import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../theme';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Logo } from '../../components/Logo';
import { AuthService } from '../../services/authService';

export const RoleSelection = ({ navigation }: any) => {
  const [loading, setLoading] = useState(false);

  const handleCustomerLogin = async () => {
    setLoading(true);
    await AuthService.loginAsCustomer();
    setLoading(false);
    navigation.replace('CustomerApp');
  };

  const handleDriverLogin = async () => {
    setLoading(true);
    await AuthService.loginAsDriver();
    setLoading(false);
    navigation.replace('DriverApp');
  };

  const handleAdminLogin = async () => {
    setLoading(true);
    await AuthService.loginAsAdmin();
    setLoading(false);
    navigation.replace('AdminApp');
  };

  return (
    <View style={styles.container}>
      <Logo size="large" style={styles.logo} />
      <Text style={styles.subtitle}>Select an app mode for testing</Text>

      <PrimaryButton 
        title={loading ? "Loading..." : "Login as Customer"} 
        onPress={handleCustomerLogin} 
        disabled={loading}
        style={styles.btn} 
      />
      
      <PrimaryButton 
        title={loading ? "Loading..." : "Login as Driver"} 
        onPress={handleDriverLogin} 
        disabled={loading}
        style={styles.btnAlt} 
        textStyle={styles.btnTextAlt}
      />

      <PrimaryButton 
        title={loading ? "Loading..." : "Login as Admin"} 
        onPress={handleAdminLogin} 
        disabled={loading}
        style={styles.btnAdmin} 
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: theme.spacing.xl, backgroundColor: theme.colors.background },
  logo: { marginBottom: theme.spacing.sm },
  subtitle: { color: theme.colors.textSecondary, textAlign: 'center', marginBottom: theme.spacing.xxl },
  btn: { marginBottom: theme.spacing.md },
  btnAlt: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.primary, marginBottom: theme.spacing.md },
  btnTextAlt: { color: theme.colors.primary },
  btnAdmin: { backgroundColor: theme.colors.secondary }
});
