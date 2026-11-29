import * as Notifications from 'expo-notifications';
import { loadAppData } from './storageService.js';
import { createNotificationService } from './notificationServiceCore.js';

export const localNotifications = createNotificationService(Notifications, loadAppData);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});
