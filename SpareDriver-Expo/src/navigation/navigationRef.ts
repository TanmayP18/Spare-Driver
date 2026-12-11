import { createNavigationContainerRef } from '@react-navigation/native';

/** Root navigation ref, used to navigate from outside React screens (e.g. notification taps). */
export const navigationRef = createNavigationContainerRef<any>();
