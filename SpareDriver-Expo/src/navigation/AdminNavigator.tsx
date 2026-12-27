import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { AdminHome } from '../screens/admin/AdminHome';
import { VerificationQueue } from '../screens/admin/VerificationQueue';
import { VerificationDetails } from '../screens/admin/VerificationDetails';
import { ReportsList } from '../screens/admin/ReportsList';
import { ReportDetails } from '../screens/admin/ReportDetails';
import { UserManagement } from '../screens/admin/UserManagement';
import { UserDetails } from '../screens/admin/UserDetails';
import { AdminStatistics } from '../screens/admin/AdminStatistics';
import { AdminRateCard } from '../screens/admin/AdminRateCard';
import { CustomerVerifications } from '../screens/admin/CustomerVerifications';
import { TravelCompanyVerificationsScreen } from '../screens/admin/TravelCompanyVerificationsScreen';
import { AdminBookings } from '../screens/admin/AdminBookings';
import { AppearanceScreen } from '../screens/shared/AppearanceScreen';
import { useLanguage } from '../context/LanguageContext';

import { ChartColumn, Flag, LayoutDashboard, ShieldCheck, Users } from 'lucide-react-native';
import { renderTabIcon, renderTabLabel, useStackScreenOptions, useTabScreenOptions } from './tabBarTheme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const AdminMainTabs = () => {
  const { t } = useLanguage();
  const screenOptions = useTabScreenOptions();
  return (
    <Tab.Navigator screenOptions={screenOptions}>
      <Tab.Screen
        name="Dashboard"
        component={AdminHome}
        options={{
          tabBarLabel: renderTabLabel(t('adminTabDashboard')),
          headerTitle: t('adminDashboard'),
          tabBarIcon: renderTabIcon(LayoutDashboard),
        }}
      />
      <Tab.Screen
        name="Verify"
        component={VerificationQueue}
        options={{
          tabBarLabel: renderTabLabel(t('adminTabVerify')),
          headerTitle: t('titleVerificationQueue'),
          tabBarIcon: renderTabIcon(ShieldCheck),
        }}
      />
      <Tab.Screen
        name="Reports"
        component={ReportsList}
        options={{
          tabBarLabel: renderTabLabel(t('adminTabReports')),
          headerTitle: t('titleAdminReports'),
          tabBarIcon: renderTabIcon(Flag),
        }}
      />
      <Tab.Screen
        name="Users"
        component={UserManagement}
        options={{
          tabBarLabel: renderTabLabel(t('adminTabUsers')),
          headerTitle: t('titleUserManagement'),
          tabBarIcon: renderTabIcon(Users),
        }}
      />
      <Tab.Screen
        name="Stats"
        component={AdminStatistics}
        options={{
          tabBarLabel: renderTabLabel(t('adminTabStats')),
          headerTitle: t('platformAnalytics'),
          tabBarIcon: renderTabIcon(ChartColumn),
        }}
      />
    </Tab.Navigator>
  );
};

export const AdminNavigator = () => {
  const { t } = useLanguage();
  const screenOptions = useStackScreenOptions();
  return (
    <Stack.Navigator initialRouteName="AdminMainTabs" screenOptions={screenOptions}>
      <Stack.Screen name="AdminMainTabs" component={AdminMainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="VerificationQueue" component={VerificationQueue} options={{ title: t('titleVerificationQueue') }} />
      <Stack.Screen name="VerificationDetails" component={VerificationDetails} options={{ title: t('titleReviewDriver') }} />
      <Stack.Screen name="CustomerVerifications" component={CustomerVerifications} options={{ title: t('covTitle') }} />
      <Stack.Screen
        name="TravelCompanyVerifications"
        component={TravelCompanyVerificationsScreen}
        options={{ title: t('tcaTitle') }}
      />
      <Stack.Screen name="ReportsList" component={ReportsList} options={{ title: t('titleAdminReports') }} />
      <Stack.Screen name="ReportDetails" component={ReportDetails} options={{ title: t('titleReportDetails') }} />
      <Stack.Screen name="UserManagement" component={UserManagement} options={{ title: t('titleUserManagement') }} />
      <Stack.Screen name="UserDetails" component={UserDetails} options={{ title: t('titleUserDetails') }} />
      <Stack.Screen name="AdminRateCard" component={AdminRateCard} options={{ title: t('titleStandardRates') }} />
      <Stack.Screen name="AdminBookings" component={AdminBookings} options={{ title: t('ahAllBookings') }} />
      <Stack.Screen name="AdminAppearance" component={AppearanceScreen} options={{ title: t('phAppearance') }} />
    </Stack.Navigator>
  );
};
