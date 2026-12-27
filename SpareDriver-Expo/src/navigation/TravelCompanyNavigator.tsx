import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Building2, Car, LayoutDashboard, ReceiptText } from 'lucide-react-native';
import { FleetDispatchDashboard } from '../screens/travel/FleetDispatchDashboard';
import { FleetGarageScreen } from '../screens/travel/FleetGarageScreen';
import { FleetLedgerScreen } from '../screens/travel/FleetLedgerScreen';
import { TravelCompanyProfile } from '../screens/travel/TravelCompanyProfile';
import { TripRequirements } from '../screens/customer/TripRequirements';
import { AvailableDrivers } from '../screens/customer/AvailableDrivers';
import { DriverProfile } from '../screens/customer/DriverProfile';
import { BookingReview } from '../screens/customer/BookingReview';
import { BookingRequestSent } from '../screens/customer/BookingRequestSent';
import { BookingDetails } from '../screens/customer/BookingDetails';
import { ReplacementDriverDiscovery } from '../screens/customer/ReplacementDriverDiscovery';
import { CustomerSafety } from '../screens/customer/CustomerSettings';
import { AppearanceScreen } from '../screens/shared/AppearanceScreen';
import { WriteReview } from '../screens/customer/WriteReview';
import { ReportUser } from '../screens/customer/ReportUser';
import { Notifications } from '../screens/customer/Notifications';
import { NotificationBellButton } from '../components/NotificationBellButton';
import { useLanguage } from '../context/LanguageContext';
import { renderTabIcon, renderTabLabel, useStackScreenOptions, useTabScreenOptions } from './tabBarTheme';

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
        name="Dispatch"
        component={FleetDispatchDashboard}
        options={{ title: t('navDispatch'), tabBarLabel: renderTabLabel(t('navDispatch')), tabBarIcon: renderTabIcon(LayoutDashboard) }}
      />
      <Tab.Screen
        name="FleetGarage"
        component={FleetGarageScreen}
        options={{ title: t('fgTitle'), tabBarLabel: renderTabLabel(t('navGarage')), tabBarIcon: renderTabIcon(Car) }}
      />
      <Tab.Screen
        name="Ledger"
        component={FleetLedgerScreen}
        options={{ title: t('navLedger'), tabBarLabel: renderTabLabel(t('navLedger')), tabBarIcon: renderTabIcon(ReceiptText) }}
      />
      <Tab.Screen
        name="Profile"
        component={TravelCompanyProfile}
        options={{ title: t('navProfile'), tabBarLabel: renderTabLabel(t('navProfile')), tabBarIcon: renderTabIcon(Building2) }}
      />
    </Tab.Navigator>
  );
};

/** Travel Company app. Booking screens and their route names are shared with CustomerNavigator. */
export const TravelCompanyNavigator = () => {
  const { t } = useLanguage();
  const screenOptions = useStackScreenOptions();
  return (
    <Stack.Navigator initialRouteName="MainTabs" screenOptions={screenOptions}>
      <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="TripRequirements" component={TripRequirements} options={{ title: t('fdDispatchBtn') }} />
      <Stack.Screen name="AvailableDrivers" component={AvailableDrivers} options={{ title: t('titleSelectDriver') }} />
      <Stack.Screen name="DriverProfile" component={DriverProfile} options={{ title: t('titleDriverProfile') }} />
      <Stack.Screen name="BookingReview" component={BookingReview} options={{ title: t('titleReviewBooking') }} />
      <Stack.Screen name="BookingRequestSent" component={BookingRequestSent} options={{ headerShown: false }} />
      <Stack.Screen name="BookingDetails" component={BookingDetails} options={{ title: t('titleBookingDetails') }} />
      <Stack.Screen
        name="ReplacementDriverDiscovery"
        component={ReplacementDriverDiscovery}
        options={{ title: t('titleFindReplacement') }}
      />
      <Stack.Screen name="WriteReview" component={WriteReview} options={{ title: t('titleWriteReview') }} />
      <Stack.Screen
        name="ReportUser"
        component={ReportUser}
        options={{ title: t('titleReportUser'), presentation: 'modal' }}
      />
      <Stack.Screen name="Notifications" component={Notifications} options={{ title: t('notifications') }} />
      <Stack.Screen name="CustomerSafety" component={CustomerSafety} options={{ title: t('phSafetyRow') }} />
      <Stack.Screen name="CompanyAppearance" component={AppearanceScreen} options={{ title: t('phAppearance') }} />
    </Stack.Navigator>
  );
};
