import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterRoleScreen } from '../screens/auth/RegisterRoleScreen';
import { RegisterFormScreen } from '../screens/auth/RegisterFormScreen';
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen';
import { GoogleUserPrefill } from '../services/authService';

const Stack = createNativeStackNavigator();

interface AuthNavigatorProps {
  pendingGoogleUser?: GoogleUserPrefill | null;
}

export const AuthNavigator = ({ pendingGoogleUser }: AuthNavigatorProps) => {
  return (
    <Stack.Navigator
      initialRouteName={pendingGoogleUser ? 'RegisterRole' : 'Login'}
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="RegisterRole">
        {(props) => <RegisterRoleScreen {...props} pendingGoogleUser={pendingGoogleUser} />}
      </Stack.Screen>
      <Stack.Screen name="RegisterForm">
        {(props) => <RegisterFormScreen {...props} pendingGoogleUser={pendingGoogleUser} />}
      </Stack.Screen>
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
    </Stack.Navigator>
  );
};
