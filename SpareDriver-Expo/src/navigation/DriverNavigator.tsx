import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { DriverHome } from '../screens/driver/DriverHome';
import { BookingRequests } from '../screens/driver/BookingRequests';
import { RequestDetails } from '../screens/driver/RequestDetails';
import { DriverBookingHistory } from '../screens/driver/DriverBookingHistory';
import { DriverBookingDetails } from '../screens/driver/DriverBookingDetails';
import { AvailabilityManager } from '../screens/driver/AvailabilityManager';
import { DriverProfile } from '../screens/driver/DriverProfile';
import { EditDriverProfile } from '../screens/driver/EditDriverProfile';
import { ReputationXP } from '../screens/driver/ReputationXP';
import { VerificationUI } from '../screens/driver/VerificationUI';
import { DriverNotifications } from '../screens/driver/DriverNotifications';
import { DriverReviews } from '../screens/driver/DriverReviews';
import { MonthlyEarningsReport } from '../screens/driver/MonthlyEarningsReport';

import { Home, Calendar, Inbox, Bell, User } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const DriverMainTabs = () => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        headerStyle: {
          backgroundColor: colors.surface,
        },
        headerTintColor: colors.primary,
        headerTitleStyle: {
          fontWeight: '600',
          color: colors.textPrimary,
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DriverHome}
        options={{
          tabBarLabel: t('navDashboard'),
          headerTitle: t('navDashboard'),
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Availability"
        component={AvailabilityManager}
        options={{
          tabBarLabel: t('navAvailability'),
          headerTitle: t('navAvailability'),
          tabBarIcon: ({ color, size }) => <Calendar color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Requests"
        component={BookingRequests}
        options={{
          tabBarLabel: t('navRequests'),
          headerTitle: t('navRequests'),
          tabBarIcon: ({ color, size }) => <Inbox color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Alerts"
        component={DriverNotifications}
        options={{
          tabBarLabel: t('navAlerts'),
          headerTitle: t('notifications'),
          tabBarIcon: ({ color, size }) => <Bell color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={DriverProfile}
        options={{
          tabBarLabel: t('navProfile'),
          headerTitle: t('navProfile'),
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
};

export const DriverNavigator = () => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  return (
    <Stack.Navigator
      initialRouteName="DriverMainTabs"
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.primary,
        headerTitleStyle: { fontWeight: '600', color: colors.textPrimary },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="DriverMainTabs" component={DriverMainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="RequestDetails" component={RequestDetails} options={{ title: t('titleRequestDetails') }} />
      <Stack.Screen name="DriverBookingDetails" component={DriverBookingDetails} options={{ title: t('titleBookingDetails') }} />
      <Stack.Screen name="DriverBookingHistory" component={DriverBookingHistory} options={{ title: t('titleBookingHistory') }} />
      <Stack.Screen name="EditDriverProfile" component={EditDriverProfile} options={{ title: t('titleEditProfile') }} />
      <Stack.Screen name="ReputationXP" component={ReputationXP} options={{ title: t('titleReputationXP') }} />
      <Stack.Screen name="VerificationUI" component={VerificationUI} options={{ title: t('titleVerificationHub') }} />
      <Stack.Screen name="DriverReviews" component={DriverReviews} options={{ title: t('titleCustomerReviews') }} />
      <Stack.Screen name="MonthlyEarningsReport" component={MonthlyEarningsReport} options={{ title: t('monthlyEarningsReport') || 'Monthly Earnings Report' }} />
    </Stack.Navigator>
  );
};
