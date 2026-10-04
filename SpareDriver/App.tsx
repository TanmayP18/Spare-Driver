import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { getAuth, onAuthStateChanged } from '@react-native-firebase/auth';
import { getFirestore, doc, getDoc } from '@react-native-firebase/firestore';

import { AuthNavigator } from './src/navigation/AuthNavigator';
import { CustomerNavigator } from './src/navigation/CustomerNavigator';
import { DriverNavigator } from './src/navigation/DriverNavigator';
import { AdminNavigator } from './src/navigation/AdminNavigator';

const RootStack = createNativeStackNavigator();

function App(): React.JSX.Element {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const auth = getAuth();
    const subscriber = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const db = getFirestore();
          const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
          if (userDoc.exists()) {
            setRole(userDoc.data()?.role || null);
          } else {
            setRole(null);
          }
        } catch (e) {
          console.error("Failed to fetch user role", e);
          setRole(null);
        }
      } else {
        setRole(null);
      }
      if (initializing) setInitializing(false);
    });
    return subscriber;
  }, [initializing]);

  if (initializing) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#1E3A8A" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <RootStack.Navigator id="root" screenOptions={{ headerShown: false }}>
          {!user || !role ? (
            <RootStack.Screen name="Auth" component={AuthNavigator} />
          ) : role === 'customer' ? (
            <RootStack.Screen name="CustomerApp" component={CustomerNavigator} />
          ) : role === 'driver' ? (
            <RootStack.Screen name="DriverApp" component={DriverNavigator} />
          ) : role === 'admin' ? (
            <RootStack.Screen name="AdminApp" component={AdminNavigator} />
          ) : null}
        </RootStack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default App;
