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

import { DriverRates, DriverSkills } from '../screens/driver/DriverSettings';
import { AppearanceScreen } from '../screens/shared/AppearanceScreen';

import { Home, Inbox, Route, User } from 'lucide-react-native';
import { NotificationBellButton } from '../components/NotificationBellButton';
import { renderTabIcon, renderTabLabel, useStackScreenOptions, useTabScreenOptions } from './tabBarTheme';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { usePendingRequestCount } from '../hooks/usePendingRequestCount';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const DriverMainTabs = () => {
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const baseOptions = useTabScreenOptions();
  const pendingRequests = usePendingRequestCount();

  return (
    <Tab.Navigator
      screenOptions={({ navigation }) => ({
        ...baseOptions,
        headerRight: () => (
          <NotificationBellButton onPress={() => navigation.getParent()?.navigate('DriverNotifications')} />
        ),
      })}
    >
      <Tab.Screen
        name="Dashboard"
        component={DriverHome}
        options={{
          tabBarLabel: renderTabLabel(t('navHome')),
          headerTitle: t('navHome'),
          tabBarIcon: renderTabIcon(Home),
        }}
      />
      <Tab.Screen
        name="Requests"
        component={BookingRequests}
        options={{
          tabBarLabel: renderTabLabel(t('navRequests')),
          headerTitle: t('navRequests'),
          tabBarIcon: renderTabIcon(Inbox),
          tabBarBadge: pendingRequests > 0 ? pendingRequests : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.danger, color: colors.textOnDanger },
        }}
      />
      <Tab.Screen
        name="Trips"
        component={DriverBookingHistory}
        options={{
          tabBarLabel: renderTabLabel(t('navTrips')),
          headerTitle: t('navTrips'),
          tabBarIcon: renderTabIcon(Route),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={DriverProfile}
        options={{
          tabBarLabel: renderTabLabel(t('navProfile')),
          headerTitle: t('navProfile'),
          tabBarIcon: renderTabIcon(User),
        }}
      />
    </Tab.Navigator>
  );
};

export const DriverNavigator = () => {
  const { t } = useLanguage();
  const screenOptions = useStackScreenOptions();

  return (
    <Stack.Navigator initialRouteName="DriverMainTabs" screenOptions={screenOptions}>
      <Stack.Screen name="DriverMainTabs" component={DriverMainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="RequestDetails" component={RequestDetails} options={{ title: t('titleRequestDetails') }} />
      <Stack.Screen name="DriverBookingDetails" component={DriverBookingDetails} options={{ title: t('titleBookingDetails') }} />
      <Stack.Screen name="AvailabilityManager" component={AvailabilityManager} options={{ title: t('dhOpenCalendar') }} />
      <Stack.Screen name="DriverRates" component={DriverRates} options={{ title: t('driverRateCardTitle') }} />
      <Stack.Screen name="DriverSkills" component={DriverSkills} options={{ title: t('dpSkills') }} />
      <Stack.Screen name="DriverAppearance" component={AppearanceScreen} options={{ title: t('phAppearance') }} />
      <Stack.Screen name="DriverNotifications" component={DriverNotifications} options={{ title: t('notifications') }} />
      <Stack.Screen name="EditDriverProfile" component={EditDriverProfile} options={{ title: t('titleEditProfile') }} />
      <Stack.Screen name="ReputationXP" component={ReputationXP} options={{ title: t('titleReputationXP') }} />
      <Stack.Screen name="VerificationUI" component={VerificationUI} options={{ title: t('titleVerificationHub') }} />
      <Stack.Screen name="DriverReviews" component={DriverReviews} options={{ title: t('titleCustomerReviews') }} />
      <Stack.Screen name="MonthlyEarningsReport" component={MonthlyEarningsReport} options={{ title: t('monthlyEarningsReport') || 'Monthly Earnings Report' }} />
    </Stack.Navigator>
  );
};
