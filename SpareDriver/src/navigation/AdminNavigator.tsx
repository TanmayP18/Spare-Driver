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

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TabIcon = ({ name, color }: { name: string, color: string }) => (
  <Text style={{ color, fontSize: 12, fontWeight: 'bold' }}>{name}</Text>
);

const AdminMainTabs = () => (
  <Tab.Navigator screenOptions={{ tabBarActiveTintColor: '#1E3A8A', headerTitleStyle: { fontWeight: '600' } }}>
    <Tab.Screen name="Dashboard" component={AdminHome} options={{ tabBarIcon: ({color}) => <TabIcon name="[Home]" color={color}/> }} />
    <Tab.Screen name="Verify" component={VerificationQueue} options={{ tabBarIcon: ({color}) => <TabIcon name="[ID]" color={color}/> }} />
    <Tab.Screen name="Reports" component={ReportsList} options={{ tabBarIcon: ({color}) => <TabIcon name="[Flag]" color={color}/> }} />
    <Tab.Screen name="Users" component={UserManagement} options={{ tabBarIcon: ({color}) => <TabIcon name="[Users]" color={color}/> }} />
    <Tab.Screen name="Stats" component={AdminStatistics} options={{ tabBarIcon: ({color}) => <TabIcon name="[Chart]" color={color}/> }} />
  </Tab.Navigator>
);

export const AdminNavigator = () => {
  return (
    <Stack.Navigator
      initialRouteName="AdminMainTabs"
      screenOptions={{
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTintColor: '#1E3A8A',
        headerTitleStyle: { fontWeight: '600' },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="AdminMainTabs" component={AdminMainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="VerificationQueue" component={VerificationQueue} options={{ title: 'Verification Queue' }} />
      <Stack.Screen name="VerificationDetails" component={VerificationDetails} options={{ title: 'Review Driver' }} />
      <Stack.Screen name="ReportsList" component={ReportsList} options={{ title: 'Reports' }} />
      <Stack.Screen name="ReportDetails" component={ReportDetails} options={{ title: 'Report Details' }} />
      <Stack.Screen name="UserManagement" component={UserManagement} options={{ title: 'User Management' }} />
      <Stack.Screen name="UserDetails" component={UserDetails} options={{ title: 'User Details' }} />
    </Stack.Navigator>
  );
};
