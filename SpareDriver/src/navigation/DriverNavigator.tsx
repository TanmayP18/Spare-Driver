import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';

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

import { Home, Calendar, Inbox, Bell, User } from 'lucide-react-native';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const DriverMainTabs = () => (
  <Tab.Navigator screenOptions={{ tabBarActiveTintColor: '#1E3A8A', headerTitleStyle: { fontWeight: '600' } }}>
    <Tab.Screen name="Dashboard" component={DriverHome} options={{ tabBarIcon: ({color, size}) => <Home color={color} size={size}/> }} />
    <Tab.Screen name="Availability" component={AvailabilityManager} options={{ tabBarIcon: ({color, size}) => <Calendar color={color} size={size}/> }} />
    <Tab.Screen name="Requests" component={BookingRequests} options={{ tabBarIcon: ({color, size}) => <Inbox color={color} size={size}/> }} />
    <Tab.Screen name="Alerts" component={DriverNotifications} options={{ tabBarIcon: ({color, size}) => <Bell color={color} size={size}/> }} />
    <Tab.Screen name="Profile" component={DriverProfile} options={{ tabBarIcon: ({color, size}) => <User color={color} size={size}/> }} />
  </Tab.Navigator>
);

export const DriverNavigator = () => {
  return (
    <Stack.Navigator
      initialRouteName="DriverMainTabs"
      screenOptions={{
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTintColor: '#1E3A8A',
        headerTitleStyle: { fontWeight: '600' },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="DriverMainTabs" component={DriverMainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="RequestDetails" component={RequestDetails} options={{ title: 'Request Details' }} />
      <Stack.Screen name="DriverBookingDetails" component={DriverBookingDetails} options={{ title: 'Booking Status' }} />
      <Stack.Screen name="DriverBookingHistory" component={DriverBookingHistory} options={{ title: 'Booking History' }} />
      <Stack.Screen name="EditDriverProfile" component={EditDriverProfile} options={{ title: 'Edit Profile' }} />
      <Stack.Screen name="ReputationXP" component={ReputationXP} options={{ title: 'Reputation & XP' }} />
      <Stack.Screen name="VerificationUI" component={VerificationUI} options={{ title: 'Verification Hub' }} />
      <Stack.Screen name="DriverReviews" component={DriverReviews} options={{ title: 'Customer Reviews' }} />
    </Stack.Navigator>
  );
};
