import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { theme } from '../../theme';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Logo } from '../../components/Logo';

export const RegisterRoleScreen = ({ navigation }: any) => {
  return (
    <View style={styles.container}>
      <Logo size="large" style={styles.logo} />
      <Text style={styles.title}>Join Spare Driver</Text>
      <Text style={styles.subtitle}>How would you like to use the app?</Text>

      <PrimaryButton 
        title="I need a Driver (Customer)" 
        onPress={() => navigation.navigate('RegisterForm', { role: 'customer' })} 
        style={styles.btn} 
      />
      
      <PrimaryButton 
        title="I am a Driver" 
        onPress={() => navigation.navigate('RegisterForm', { role: 'driver' })} 
        style={styles.btnAlt} 
        textStyle={styles.btnTextAlt}
      />

      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
        <Text style={styles.backText}>Back to Login</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: theme.spacing.xl, backgroundColor: theme.colors.background },
  logo: { marginBottom: theme.spacing.sm },
  title: { fontSize: 24, fontWeight: 'bold', color: theme.colors.textPrimary, textAlign: 'center', marginBottom: theme.spacing.xs },
  subtitle: { color: theme.colors.textSecondary, textAlign: 'center', marginBottom: theme.spacing.xxl },
  btn: { marginBottom: theme.spacing.md },
  btnAlt: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.primary, marginBottom: theme.spacing.xl },
  btnTextAlt: { color: theme.colors.primary },
  backBtn: { alignItems: 'center' },
  backText: { color: theme.colors.textSecondary, fontWeight: '500' }
});
