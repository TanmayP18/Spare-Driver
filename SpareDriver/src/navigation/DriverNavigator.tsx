import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';

import { DriverHome } from '../screens/driver/DriverHome';
import { BookingRequests } from '../screens/driver/BookingRequests';
import { RequestDetails } from '../screens/driver/RequestDetails';
import { DriverBookingDetails } from '../screens/driver/DriverBookingDetails';
import { AvailabilityManager } from '../screens/driver/AvailabilityManager';
import { DriverProfile } from '../screens/driver/DriverProfile';
import { EditDriverProfile } from '../screens/driver/EditDriverProfile';
import { ReputationXP } from '../screens/driver/ReputationXP';
import { VerificationUI } from '../screens/driver/VerificationUI';
import { DriverNotifications } from '../screens/driver/DriverNotifications';

import { DriverReviews } from '../screens/driver/DriverReviews';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TabIcon = ({ name, color }: { name: string, color: string }) => (
  <Text style={{ color, fontSize: 12, fontWeight: 'bold' }}>{name}</Text>
);

const DriverMainTabs = () => (
  <Tab.Navigator screenOptions={{ tabBarActiveTintColor: '#1E3A8A', headerTitleStyle: { fontWeight: '600' } }}>
    <Tab.Screen name="Dashboard" component={DriverHome} options={{ tabBarIcon: ({color}) => <TabIcon name="[Home]" color={color}/> }} />
    <Tab.Screen name="Availability" component={AvailabilityManager} options={{ tabBarIcon: ({color}) => <TabIcon name="[Cal]" color={color}/> }} />
    <Tab.Screen name="Requests" component={BookingRequests} options={{ tabBarIcon: ({color}) => <TabIcon name="[Req]" color={color}/> }} />
    <Tab.Screen name="Alerts" component={DriverNotifications} options={{ tabBarIcon: ({color}) => <TabIcon name="[Bell]" color={color}/> }} />
    <Tab.Screen name="Profile" component={DriverProfile} options={{ tabBarIcon: ({color}) => <TabIcon name="[User]" color={color}/> }} />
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
      <Stack.Screen name="EditDriverProfile" component={EditDriverProfile} options={{ title: 'Edit Profile' }} />
      <Stack.Screen name="ReputationXP" component={ReputationXP} options={{ title: 'Reputation & XP' }} />
      <Stack.Screen name="VerificationUI" component={VerificationUI} options={{ title: 'Verification Hub' }} />
      <Stack.Screen name="DriverReviews" component={DriverReviews} options={{ title: 'Customer Reviews' }} />
    </Stack.Navigator>
  );
};
