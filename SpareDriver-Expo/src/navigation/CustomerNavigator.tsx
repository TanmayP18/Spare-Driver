import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { CustomerHome } from '../screens/customer/CustomerHome';
import { TripRequirements } from '../screens/customer/TripRequirements';
import { AvailableDrivers } from '../screens/customer/AvailableDrivers';
import { DriverProfile } from '../screens/customer/DriverProfile';
import { BookingReview } from '../screens/customer/BookingReview';
import { BookingRequestSent } from '../screens/customer/BookingRequestSent';
import { BookingHistory } from '../screens/customer/BookingHistory';
import { Notifications } from '../screens/customer/Notifications';
import { CustomerProfile } from '../screens/customer/CustomerProfile';
import { EditCustomerProfile } from '../screens/customer/EditCustomerProfile';
import { BookingDetails } from '../screens/customer/BookingDetails';
import { ReplacementDriverDiscovery } from '../screens/customer/ReplacementDriverDiscovery';
import { WriteReview } from '../screens/customer/WriteReview';
import { ReportUser } from '../screens/customer/ReportUser';
import { Home, List, Bell, User } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const MainTabs = () => {
  const { colors, isDark } = useAppTheme();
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
        name="Home"
        component={CustomerHome}
        options={{
          tabBarLabel: t('navHome'),
          headerTitle: t('appName'),
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Bookings"
        component={BookingHistory}
        options={{
          tabBarLabel: t('navBookings'),
          headerTitle: t('navBookings'),
          tabBarIcon: ({ color, size }) => <List color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Notifications"
        component={Notifications}
        options={{
          tabBarLabel: t('navAlerts'),
          headerTitle: t('notifications'),
          tabBarIcon: ({ color, size }) => <Bell color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={CustomerProfile}
        options={{
          tabBarLabel: t('navProfile'),
          headerTitle: t('navProfile'),
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
};

export const CustomerNavigator = () => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  return (
    <Stack.Navigator
      initialRouteName="MainTabs"
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.primary,
        headerTitleStyle: { fontWeight: '600', color: colors.textPrimary },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="TripRequirements" component={TripRequirements} options={{ title: t('titleTripDetails') }} />
      <Stack.Screen name="AvailableDrivers" component={AvailableDrivers} options={{ title: t('titleSelectDriver') }} />
      <Stack.Screen name="DriverProfile" component={DriverProfile} options={{ title: t('titleDriverProfile') }} />
      <Stack.Screen name="BookingReview" component={BookingReview} options={{ title: t('titleReviewBooking') }} />
      <Stack.Screen name="BookingRequestSent" component={BookingRequestSent} options={{ headerShown: false }} />
      <Stack.Screen name="BookingDetails" component={BookingDetails} options={{ title: t('titleBookingDetails') }} />
      <Stack.Screen name="ReplacementDriverDiscovery" component={ReplacementDriverDiscovery} options={{ title: t('titleFindReplacement') }} />
      <Stack.Screen name="WriteReview" component={WriteReview} options={{ title: t('titleWriteReview') }} />
      <Stack.Screen name="ReportUser" component={ReportUser} options={{ title: t('titleReportUser'), presentation: 'modal' }} />
      <Stack.Screen name="EditCustomerProfile" component={EditCustomerProfile} options={{ title: t('titleEditProfile') }} />
    </Stack.Navigator>
  );
};
