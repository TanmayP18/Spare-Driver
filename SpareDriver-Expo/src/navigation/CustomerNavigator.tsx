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
import { MyDrivers } from '../screens/customer/MyDrivers';
import {
  CustomerGarage,
  CustomerSafety,
  CustomerVerification,
} from '../screens/customer/CustomerSettings';
import { AppearanceScreen } from '../screens/shared/AppearanceScreen';
import { BookingDetails } from '../screens/customer/BookingDetails';
import { ReplacementDriverDiscovery } from '../screens/customer/ReplacementDriverDiscovery';
import { WriteReview } from '../screens/customer/WriteReview';
import { ReportUser } from '../screens/customer/ReportUser';
import { ClipboardList, House, User, Users } from 'lucide-react-native';
import { NotificationBellButton } from '../components/NotificationBellButton';
import { renderTabIcon, renderTabLabel, useStackScreenOptions, useTabScreenOptions } from './tabBarTheme';
import { useLanguage } from '../context/LanguageContext';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const MainTabs = () => {
  const { t } = useLanguage();
  const baseOptions = useTabScreenOptions();

  return (
    <Tab.Navigator
      screenOptions={({ navigation }) => ({
        ...baseOptions,
        headerRight: () => (
          <NotificationBellButton onPress={() => navigation.getParent()?.navigate('Notifications')} />
        ),
      })}
    >
      <Tab.Screen
        name="Home"
        component={CustomerHome}
        options={{
          tabBarLabel: renderTabLabel(t('navHome')),
          headerTitle: t('appName'),
          tabBarIcon: renderTabIcon(House),
        }}
      />
      <Tab.Screen
        name="Bookings"
        component={BookingHistory}
        options={{
          tabBarLabel: renderTabLabel(t('navTrips')),
          headerTitle: t('navTrips'),
          tabBarIcon: renderTabIcon(ClipboardList),
        }}
      />
      <Tab.Screen
        name="MyDrivers"
        component={MyDrivers}
        options={{
          tabBarLabel: renderTabLabel(t('navDriversTab')),
          headerTitle: t('myDrivers'),
          tabBarIcon: renderTabIcon(Users),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={CustomerProfile}
        options={{
          tabBarLabel: renderTabLabel(t('navProfile')),
          headerTitle: t('navProfile'),
          tabBarIcon: renderTabIcon(User),
        }}
      />
    </Tab.Navigator>
  );
};

export const CustomerNavigator = () => {
  const { t } = useLanguage();
  const screenOptions = useStackScreenOptions();

  return (
    <Stack.Navigator initialRouteName="MainTabs" screenOptions={screenOptions}>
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
      <Stack.Screen name="Notifications" component={Notifications} options={{ title: t('notifications') }} />
      <Stack.Screen name="EditCustomerProfile" component={EditCustomerProfile} options={{ title: t('titleEditProfile') }} />
      <Stack.Screen name="CustomerGarage" component={CustomerGarage} options={{ title: t('garageTitle') }} />
      <Stack.Screen name="CustomerVerification" component={CustomerVerification} options={{ title: t('phVerification') }} />
      <Stack.Screen name="CustomerSafety" component={CustomerSafety} options={{ title: t('phSafetyRow') }} />
      <Stack.Screen name="CustomerAppearance" component={AppearanceScreen} options={{ title: t('phAppearance') }} />
    </Stack.Navigator>
  );
};
