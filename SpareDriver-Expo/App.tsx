import React, { useState, useEffect } from 'react';
import { View, Text, Image, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { getAuth, onAuthStateChanged } from '@react-native-firebase/auth';
import { getFirestore, doc, onSnapshot } from '@react-native-firebase/firestore';

import { AuthNavigator } from './src/navigation/AuthNavigator';
import {
  AuthService,
  GoogleUserPrefill,
  isEmailPasswordSignupInFlight,
  resolveAuthProfileSnapshot,
} from './src/services/authService';
import { CustomerNavigator } from './src/navigation/CustomerNavigator';
import { DriverNavigator } from './src/navigation/DriverNavigator';
import { TravelCompanyNavigator } from './src/navigation/TravelCompanyNavigator';
import { AdminNavigator } from './src/navigation/AdminNavigator';
import { LanguageProvider, useLanguage } from './src/context/LanguageContext';
import { ThemeProvider, useAppTheme } from './src/context/ThemeContext';
import { PrimaryButton } from './src/components/PrimaryButton';
import { AppDialogHost } from './src/components/AppDialogHost';
import { OfflineBanner } from './src/components/OfflineBanner';
import { PhotoCompressorHost } from './src/components/PhotoCompressorHost';
import { detachLiveTrackingOnAuthChange } from './src/utils/liveTrackingManager';
import { onBeforeSignOut } from './src/utils/signOutSignal';
import { navigationRef } from './src/navigation/navigationRef';
import { useNativeNotifications } from './src/hooks/useNativeNotifications';
import { darkColors } from './src/theme';
import { configureNotificationHandler, ensureNotificationChannels } from './src/utils/localNotificationService';

// Register foreground notification behavior unconditionally before login so
// fresh-install registration OTP banners always display in the foreground.
configureNotificationHandler();

const SPLASH_MIN_DURATION_MS = 1200;
const SPLASH_LOGO = require('./assets/icon.png');

const RootStack = createNativeStackNavigator();

function MainNavigation(): React.JSX.Element {
  const [initializing, setInitializing] = useState(true);
  const [minSplashDone, setMinSplashDone] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<string | null>(null);
  const [pendingProfile, setPendingProfile] = useState<GoogleUserPrefill | null>(null);
  const [profileLoadError, setProfileLoadError] = useState<{ code?: string; message: string } | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const { isDark, colors } = useAppTheme();
  const { t } = useLanguage();
  useNativeNotifications(user?.uid ?? null, role, t);

  useEffect(() => {
    ensureNotificationChannels().catch(() => {});
    const timer = setTimeout(() => {
      setMinSplashDone(true);
    }, SPLASH_MIN_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const auth = getAuth();
    let userDocUnsubscribe: (() => void) | undefined;

    const subscriber = onAuthStateChanged(auth, (currentUser) => {
      // A different (or no) account now owns this device: drop any other user's GPS stream.
      detachLiveTrackingOnAuthChange(currentUser?.uid ?? null);
      if (userDocUnsubscribe) {
        userDocUnsubscribe();
        userDocUnsubscribe = undefined;
      }

      setUser(currentUser);
      if (currentUser) {
        setProfileLoadError(null);
        const db = getFirestore();
        userDocUnsubscribe = onSnapshot(
          doc(db, 'users', currentUser.uid),
          (userDoc) => {
            const resolution = resolveAuthProfileSnapshot({
              currentUser,
              snapshotExists: userDoc.exists(),
              snapshotData: userDoc.data(),
              signupInFlight: isEmailPasswordSignupInFlight(),
            });

            if (resolution.status === 'ready') {
              setRole(resolution.role);
              setPendingProfile(null);
              setProfileLoadError(null);
            } else if (resolution.status === 'signup_in_flight') {
              setRole(null);
              setPendingProfile(null);
            } else if (resolution.status === 'needs_profile_completion') {
              setRole(null);
              setPendingProfile(resolution.profile);
              setProfileLoadError(null);
            }
            setInitializing(false);
          },
          (err: any) => {
            console.error('Failed to observe user profile', err);
            const resolution = resolveAuthProfileSnapshot({
              currentUser,
              snapshotExists: false,
              snapshotError: err,
            });
            setRole(null);
            setPendingProfile(null);
            if (resolution.status === 'error') {
              setProfileLoadError(resolution.error);
            }
            setInitializing(false);
          }
        );
      } else {
        setRole(null);
        setPendingProfile(null);
        setProfileLoadError(null);
        setInitializing(false);
      }
    });

    // Show the guest screens first, so every signed-in listener is closed before the token goes away.
    const stopSignOutWatch = onBeforeSignOut(() => {
      userDocUnsubscribe?.();
      userDocUnsubscribe = undefined;
      setUser(null);
      setRole(null);
      setPendingProfile(null);
    });

    return () => {
      subscriber();
      stopSignOutWatch();
      if (userDocUnsubscribe) {
        userDocUnsubscribe();
      }
    };
  }, [retryTick]);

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

  if (initializing || !minSplashDone) {
    return (
      <View style={[styles.splashContainer, { backgroundColor: darkColors.surfaceSunken }]}>
        <StatusBar style="light" />
        <Image source={SPLASH_LOGO} style={styles.splashLogo} resizeMode="contain" />
        <Text style={[styles.splashTitle, { color: darkColors.textPrimary }]}>
          Spare <Text style={{ color: darkColors.accent }}>Driver</Text>
        </Text>
        <ActivityIndicator size="small" color={darkColors.accent} style={styles.splashSpinner} />
      </View>
    );
  }

  if (user && !role && profileLoadError) {
    return (
      <SafeAreaView style={[styles.errorContainer, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <View style={[styles.errorCard, { backgroundColor: colors.surface, borderColor: colors.danger }]}>
          <Text style={[styles.errorTitle, { color: colors.danger }]}>{t('profileLoadErrorTitle')}</Text>
          <Text style={[styles.errorDesc, { color: colors.textSecondary }]}>{t('profileLoadErrorDesc')}</Text>
          <Text style={[styles.errorCodeText, { color: colors.textSecondary }]}>
            {profileLoadError.code ? `${profileLoadError.code}: ` : ''}
            {profileLoadError.message}
          </Text>
          <PrimaryButton
            title={t('retry')}
            onPress={() => {
              setInitializing(true);
              setRetryTick((n) => n + 1);
            }}
            style={styles.retryBtn}
          />
          <PrimaryButton
            title={t('signOut')}
            onPress={() => {
              AuthService.logout().catch(() => {});
            }}
            style={[styles.signOutBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            textStyle={{ color: colors.textPrimary }}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <RootStack.Navigator id="root" screenOptions={{ headerShown: false }}>
        {!user || !role ? (
          <RootStack.Screen name="Auth">
            {() => (
              <AuthNavigator
                key={pendingProfile ? `pending-${pendingProfile.uid}` : 'guest'}
                pendingGoogleUser={pendingProfile}
              />
            )}
          </RootStack.Screen>
        ) : role === 'customer' ? (
          <RootStack.Screen name="CustomerApp" component={CustomerNavigator} />
        ) : role === 'driver' ? (
          <RootStack.Screen name="DriverApp" component={DriverNavigator} />
        ) : role === 'travel_company' ? (
          <RootStack.Screen name="TravelCompanyApp" component={TravelCompanyNavigator} />
        ) : role === 'admin' ? (
          <RootStack.Screen name="AdminApp" component={AdminNavigator} />
        ) : null}
      </RootStack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  splashLogo: {
    width: 180,
    height: 180,
    borderRadius: 36,
  },
  splashTitle: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginTop: 12,
  },
  splashSpinner: {
    marginTop: 28,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  errorCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 20,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  errorDesc: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  errorCodeText: {
    fontSize: 12,
    fontFamily: 'monospace',
    marginBottom: 16,
  },
  retryBtn: {
    marginBottom: 10,
  },
  signOutBtn: {
    borderWidth: 1,
  },
});

function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <ThemeProvider>
          <MainNavigation />
          <OfflineBanner />
          <PhotoCompressorHost />
          <AppDialogHost />
        </ThemeProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}

export default App;
