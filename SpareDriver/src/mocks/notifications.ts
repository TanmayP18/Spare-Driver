import { NotificationPayload } from '../types';

export let MOCK_NOTIFICATIONS: NotificationPayload[] = [
  {
    id: 'notif_1',
    title: 'Booking Accepted',
    body: 'Suresh Patil has accepted your booking for 15 Oct.',
    timestamp: new Date().toISOString(),
    read: false,
    type: 'booking_accepted'
  },
  {
    id: 'notif_2',
    title: 'Review Reminder',
    body: 'How was your recent trip with Rajesh Kumar? Leave a review.',
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    read: true,
    type: 'review_reminder'
  }
];

export const addMockNotification = (notif: NotificationPayload) => {
  MOCK_NOTIFICATIONS = [notif, ...MOCK_NOTIFICATIONS];
};
