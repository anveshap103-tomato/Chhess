import { createNavigationContainerRef, NavigationContainer } from '@react-navigation/native';
import { useCallback, useEffect, useRef } from 'react';
import { Alert, AppState, StatusBar } from 'react-native';
import * as Notifications from 'expo-notifications';
import AppNavigator from './src/navigation/AppNavigator';
import { loadAppData } from './src/services/storageService';
import { localNotifications } from './src/services/notificationService';
import { REMINDER_TYPE } from './src/services/notificationServiceCore';

const navigationRef = createNavigationContainerRef();

export default function App() {
  const pendingNotificationRef = useRef(null);
  const processedResponsesRef = useRef(new Set());
  const appStateRef = useRef(AppState.currentState);
  const notificationErrorRef = useRef('');

  const handleNotificationResponse = useCallback(async (response) => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const request = response.notification?.request;
    const data = request?.content?.data;
    if (data?.type !== REMINDER_TYPE || typeof data.gameId !== 'string') return;
    const responseId = request.identifier;
    if (responseId && processedResponsesRef.current.has(responseId)) return;
    if (responseId) processedResponsesRef.current.add(responseId);

    let gameExists = false;
    try {
      const appData = await loadAppData();
      gameExists = appData.activeGame?.id === data.gameId;
    } catch {
      // Home displays storage errors and keeps the stored data available for recovery.
    }
    const tap = { gameId: data.gameId, gameExists, identifier: responseId || String(Date.now()) };
    if (navigationRef.isReady()) navigationRef.navigate('Home', { notificationTap: tap });
    else pendingNotificationRef.current = tap;
    Notifications.clearLastNotificationResponseAsync().catch(() => {});
  }, []);

  const onNavigationReady = useCallback(() => {
    const pending = pendingNotificationRef.current;
    if (!pending) return;
    pendingNotificationRef.current = null;
    navigationRef.navigate('Home', { notificationTap: pending });
  }, []);

  useEffect(() => {
    localNotifications.cancelReminder().catch(() => {
      notificationErrorRef.current = 'A scheduled game reminder could not be cancelled.';
      Alert.alert('Reminder update failed', notificationErrorRef.current);
      notificationErrorRef.current = '';
    });
    const receivedSubscription = Notifications.addNotificationResponseReceivedListener(handleNotificationResponse);
    Notifications.getLastNotificationResponseAsync()
      .then(handleNotificationResponse)
      .catch(() => {});

    const appStateSubscription = AppState.addEventListener('change', (nextState) => {
      const previousState = appStateRef.current;
      appStateRef.current = nextState;
      if (nextState === 'active') {
        localNotifications.cancelReminder().catch(() => {
          notificationErrorRef.current = 'A scheduled game reminder could not be cancelled.';
        });
        if (notificationErrorRef.current) {
          Alert.alert('Reminder update failed', notificationErrorRef.current);
          notificationErrorRef.current = '';
        }
      } else if (previousState === 'active') {
        setTimeout(() => {
          if (appStateRef.current === 'active') return;
          localNotifications.scheduleReminderForSavedGame().catch(() => {
            notificationErrorRef.current = 'Your unfinished-game reminder could not be scheduled.';
          });
        }, 250);
      }
    });

    return () => {
      receivedSubscription.remove();
      appStateSubscription.remove();
    };
  }, [handleNotificationResponse]);

  return (
    <NavigationContainer ref={navigationRef} onReady={onNavigationReady}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f4ef" />
      <AppNavigator />
    </NavigationContainer>
  );
}
