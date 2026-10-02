import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { RoleSelection } from './src/screens/auth/RoleSelection';
import { CustomerNavigator } from './src/navigation/CustomerNavigator';
import { DriverNavigator } from './src/navigation/DriverNavigator';
import { AdminNavigator } from './src/navigation/AdminNavigator';

const RootStack = createNativeStackNavigator();

function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <RootStack.Navigator id="root" screenOptions={{ headerShown: false }} initialRouteName="RoleSelection">
          <RootStack.Screen name="RoleSelection" component={RoleSelection} />
          <RootStack.Screen name="CustomerApp" component={CustomerNavigator} />
          <RootStack.Screen name="DriverApp" component={DriverNavigator} />
          <RootStack.Screen name="AdminApp" component={AdminNavigator} />
        </RootStack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default App;
