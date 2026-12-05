import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';

import { AdminHome } from '../screens/admin/AdminHome';
import { VerificationQueue } from '../screens/admin/VerificationQueue';
import { VerificationDetails } from '../screens/admin/VerificationDetails';
import { ReportsList } from '../screens/admin/ReportsList';
import { ReportDetails } from '../screens/admin/ReportDetails';
import { UserManagement } from '../screens/admin/UserManagement';
import { UserDetails } from '../screens/admin/UserDetails';
import { AdminStatistics } from '../screens/admin/AdminStatistics';
import { AdminRateCard } from '../screens/admin/AdminRateCard';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

import { Home, Shield, Flag, Users, BarChart } from 'lucide-react-native';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const AdminMainTabs = () => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: { fontWeight: '600' },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={AdminHome}
        options={{
          tabBarLabel: t('adminTabDashboard'),
          headerTitle: t('adminDashboard'),
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Verify"
        component={VerificationQueue}
        options={{
          tabBarLabel: t('adminTabVerify'),
          headerTitle: t('titleVerificationQueue'),
          tabBarIcon: ({ color, size }) => <Shield color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Reports"
        component={ReportsList}
        options={{
          tabBarLabel: t('adminTabReports'),
          headerTitle: t('titleAdminReports'),
          tabBarIcon: ({ color, size }) => <Flag color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Users"
        component={UserManagement}
        options={{
          tabBarLabel: t('adminTabUsers'),
          headerTitle: t('titleUserManagement'),
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Stats"
        component={AdminStatistics}
        options={{
          tabBarLabel: t('adminTabStats'),
          headerTitle: t('platformAnalytics'),
          tabBarIcon: ({ color, size }) => <BarChart color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
};

export const AdminNavigator = () => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  return (
    <Stack.Navigator
      initialRouteName="AdminMainTabs"
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: { fontWeight: '600' },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="AdminMainTabs" component={AdminMainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="VerificationQueue" component={VerificationQueue} options={{ title: t('titleVerificationQueue') }} />
      <Stack.Screen name="VerificationDetails" component={VerificationDetails} options={{ title: t('titleReviewDriver') }} />
      <Stack.Screen name="ReportsList" component={ReportsList} options={{ title: t('titleAdminReports') }} />
      <Stack.Screen name="ReportDetails" component={ReportDetails} options={{ title: t('titleReportDetails') }} />
      <Stack.Screen name="UserManagement" component={UserManagement} options={{ title: t('titleUserManagement') }} />
      <Stack.Screen name="UserDetails" component={UserDetails} options={{ title: t('titleUserDetails') }} />
      <Stack.Screen name="AdminRateCard" component={AdminRateCard} options={{ title: t('titleStandardRates') }} />
    </Stack.Navigator>
  );
};
