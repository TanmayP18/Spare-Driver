/* eslint-env jest */
// Jest manual mock for expo-notifications (auto-applied to the node module
// because this folder sits next to node_modules). Keeps scheduled
// notifications in memory so tests can assert on schedule/cancel behaviour.

let idCounter = 0;
const scheduled = new Map();

const AndroidImportance = {
  UNKNOWN: 0,
  UNSPECIFIED: 1,
  NONE: 2,
  MIN: 3,
  LOW: 4,
  DEFAULT: 5,
  HIGH: 6,
  MAX: 7,
};

const SchedulableTriggerInputTypes = {
  CALENDAR: 'calendar',
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  YEARLY: 'yearly',
  DATE: 'date',
  TIME_INTERVAL: 'timeInterval',
};

const AndroidNotificationPriority = {
  MIN: 'min',
  LOW: 'low',
  DEFAULT: 'default',
  HIGH: 'high',
  MAX: 'max',
};

const AndroidNotificationVisibility = {
  UNKNOWN: 0,
  PUBLIC: 1,
  PRIVATE: 2,
  SECRET: 3,
};

const scheduleNotificationAsync = jest.fn(async request => {
  idCounter += 1;
  const id = request?.identifier || `mock-notification-${idCounter}`;
  scheduled.set(id, request);
  return id;
});

const cancelScheduledNotificationAsync = jest.fn(async id => {
  scheduled.delete(id);
});

const cancelAllScheduledNotificationsAsync = jest.fn(async () => {
  scheduled.clear();
});

const getAllScheduledNotificationsAsync = jest.fn(async () =>
  Array.from(scheduled.entries()).map(([identifier, request]) => ({
    identifier,
    ...request,
  })),
);

const subscription = () => ({ remove: jest.fn() });

module.exports = {
  AndroidImportance,
  AndroidNotificationPriority,
  AndroidNotificationVisibility,
  SchedulableTriggerInputTypes,
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({
    status: 'granted',
    granted: true,
    canAskAgain: true,
  })),
  requestPermissionsAsync: jest.fn(async () => ({
    status: 'granted',
    granted: true,
    canAskAgain: true,
  })),
  scheduleNotificationAsync,
  cancelScheduledNotificationAsync,
  cancelAllScheduledNotificationsAsync,
  getAllScheduledNotificationsAsync,
  dismissNotificationAsync: jest.fn(async () => undefined),
  addNotificationResponseReceivedListener: jest.fn(subscription),
  addNotificationReceivedListener: jest.fn(subscription),
  getLastNotificationResponseAsync: jest.fn(async () => null),
  clearLastNotificationResponseAsync: jest.fn(async () => undefined),
  clearLastNotificationResponse: jest.fn(),
  __resetMock: () => {
    idCounter = 0;
    scheduled.clear();
  },
  __getScheduled: () => scheduled,
};
