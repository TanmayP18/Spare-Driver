import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { getAuth, onAuthStateChanged } from '@react-native-firebase/auth';
import { getFirestore, doc, getDoc } from '@react-native-firebase/firestore';

import { AuthNavigator } from './src/navigation/AuthNavigator';
import { CustomerNavigator } from './src/navigation/CustomerNavigator';
import { DriverNavigator } from './src/navigation/DriverNavigator';
import { AdminNavigator } from './src/navigation/AdminNavigator';
import { LanguageProvider } from './src/context/LanguageContext';
import { ThemeProvider, useAppTheme } from './src/context/ThemeContext';

const RootStack = createNativeStackNavigator();

function MainNavigation(): React.JSX.Element {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<string | null>(null);
  const { isDark, colors } = useAppTheme();

  useEffect(() => {
    const auth = getAuth();
    const subscriber = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const db = getFirestore();
          const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
          if (userDoc.exists()) {
            setRole(userDoc.data()?.role || null);
          } else {
            setRole(null);
          }
        } catch (e) {
          console.error("Failed to fetch user role", e);
          setRole(null);
        }
      } else {
        setRole(null);
      }
      if (initializing) setInitializing(false);
    });
    return subscriber;
  }, [initializing]);

  const navTheme = isDark
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: colors.background,
          card: colors.surface,
          text: colors.textPrimary,
          border: colors.border,
          primary: colors.primary,
        },
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: colors.background,
          card: colors.surface,
          text: colors.textPrimary,
          border: colors.border,
          primary: colors.primary,
        },
      };

  if (initializing) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <RootStack.Navigator id="root" screenOptions={{ headerShown: false }}>
        {!user || !role ? (
          <RootStack.Screen name="Auth" component={AuthNavigator} />
        ) : role === 'customer' ? (
          <RootStack.Screen name="CustomerApp" component={CustomerNavigator} />
        ) : role === 'driver' ? (
          <RootStack.Screen name="DriverApp" component={DriverNavigator} />
        ) : role === 'admin' ? (
          <RootStack.Screen name="AdminApp" component={AdminNavigator} />
        ) : null}
      </RootStack.Navigator>
    </NavigationContainer>
  );
}

function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <ThemeProvider>
          <MainNavigation />
        </ThemeProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}

export default App;
