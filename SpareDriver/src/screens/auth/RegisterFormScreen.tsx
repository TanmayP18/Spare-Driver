import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AuthService } from '../../services/authService';

export const RegisterFormScreen = ({ route, navigation }: any) => {
  const { role } = route.params;
  const isDriver = role === 'driver';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [experience, setExperience] = useState('');
  const [basicRate, setBasicRate] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    if (!fullName || !email || !phone || !password || !confirmPassword) {
      setError('Please fill all required fields');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (isDriver && (!experience || !basicRate)) {
      setError('Please provide your experience and basic rate');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const data = {
        fullName,
        email,
        phone,
        password,
        ...(isDriver ? {
          experience: parseInt(experience, 10),
          basicRate: parseFloat(basicRate)
        } : {})
      };

      if (isDriver) {
        await AuthService.registerDriver(data);
      } else {
        await AuthService.registerCustomer(data);
      }
    } catch (e: any) {
      const code = e.code;
      if (code === 'auth/email-already-in-use') {
        setError('This email is already registered.');
      } else if (code === 'auth/weak-password') {
        setError('Password must meet the required security requirements.');
      } else if (code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else if (code === 'auth/network-request-failed') {
        setError('Unable to connect. Please check your internet connection.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Create {isDriver ? 'Driver' : 'Customer'} Account</Text>
        
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <FormInput label="Full Name" placeholder="John Doe" value={fullName} onChangeText={setFullName} />
        <FormInput label="Email Address" placeholder="john@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <FormInput label="Phone Number" placeholder="+91 98765 43210" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        
        {isDriver && (
          <>
            <FormInput label="Years of Experience" placeholder="e.g. 3" value={experience} onChangeText={setExperience} keyboardType="numeric" />
            <FormInput label="Indicative Basic Rate (₹/day)" placeholder="e.g. 500" value={basicRate} onChangeText={setBasicRate} keyboardType="numeric" />
          </>
        )}

        <FormInput label="Password" placeholder="Minimum 6 characters" value={password} onChangeText={setPassword} secureTextEntry />
        <FormInput label="Confirm Password" placeholder="Re-enter password" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />

        <PrimaryButton 
          title={loading ? "Creating Account..." : "Register"} 
          onPress={handleRegister} 
          disabled={loading}
          style={styles.registerBtn}
        />

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { flexGrow: 1, padding: theme.spacing.xl, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: theme.spacing.xl },
  errorText: { color: theme.colors.danger, marginBottom: theme.spacing.md },
  registerBtn: { marginTop: theme.spacing.md, marginBottom: theme.spacing.lg },
  backBtn: { alignItems: 'center', marginBottom: theme.spacing.xl },
  backText: { color: theme.colors.textSecondary, fontWeight: '500' }
});
