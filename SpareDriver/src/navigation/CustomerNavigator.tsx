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

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const MainTabs = () => (
  <Tab.Navigator screenOptions={{ tabBarActiveTintColor: '#1E3A8A', headerTitleStyle: { fontWeight: '600' } }}>
    <Tab.Screen name="Home" component={CustomerHome} options={{ tabBarIcon: ({color, size}) => <Home color={color} size={size}/> }} />
    <Tab.Screen name="Bookings" component={BookingHistory} options={{ tabBarIcon: ({color, size}) => <List color={color} size={size}/> }} />
    <Tab.Screen name="Notifications" component={Notifications} options={{ tabBarIcon: ({color, size}) => <Bell color={color} size={size}/> }} />
    <Tab.Screen name="Profile" component={CustomerProfile} options={{ tabBarIcon: ({color, size}) => <User color={color} size={size}/> }} />
  </Tab.Navigator>
);

export const CustomerNavigator = () => {
  return (
    <Stack.Navigator
      initialRouteName="MainTabs"
      screenOptions={{
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTintColor: '#1E3A8A',
        headerTitleStyle: { fontWeight: '600' },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="TripRequirements" component={TripRequirements} options={{ title: 'Trip Details' }} />
      <Stack.Screen name="AvailableDrivers" component={AvailableDrivers} options={{ title: 'Select a Driver' }} />
      <Stack.Screen name="DriverProfile" component={DriverProfile} options={{ title: 'Driver Profile' }} />
      <Stack.Screen name="BookingReview" component={BookingReview} options={{ title: 'Review Booking' }} />
      <Stack.Screen name="BookingRequestSent" component={BookingRequestSent} options={{ headerShown: false }} />
      <Stack.Screen name="BookingDetails" component={BookingDetails} options={{ title: 'Booking Details' }} />
      <Stack.Screen name="ReplacementDriverDiscovery" component={ReplacementDriverDiscovery} options={{ title: 'Find Replacement' }} />
      <Stack.Screen name="WriteReview" component={WriteReview} options={{ title: 'Write Review' }} />
      <Stack.Screen name="ReportUser" component={ReportUser} options={{ title: 'Report User', presentation: 'modal' }} />
      <Stack.Screen name="EditCustomerProfile" component={EditCustomerProfile} options={{ title: 'Edit Profile' }} />
    </Stack.Navigator>
  );
};
