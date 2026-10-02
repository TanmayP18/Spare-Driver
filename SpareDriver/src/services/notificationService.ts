import { NotificationPayload } from '../types';
import { MOCK_NOTIFICATIONS } from '../mocks/notifications';

export const NotificationService = {
  getCustomerNotifications: async (): Promise<NotificationPayload[]> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve([...MOCK_NOTIFICATIONS]);
      }, 300);
    });
  }
};
