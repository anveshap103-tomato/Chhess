export const REMINDER_CHANNEL_ID = 'unfinished-game-reminders';
export const REMINDER_TYPE = 'unfinished-game-reminder';
export const REMINDER_DELAY_SECONDS = 24 * 60 * 60;

export function createNotificationService(notifications, loadAppData) {
  let operationQueue = Promise.resolve();
  let channelReady = false;

  function serialize(operation) {
    const result = operationQueue.then(operation);
    operationQueue = result.then(() => undefined, () => undefined);
    return result;
  }

  async function ensureChannel() {
    if (notifications.setNotificationChannelAsync && !channelReady) {
      await notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
        name: 'Game reminders',
        description: 'A gentle reminder about your unfinished chess game.',
        importance: notifications.AndroidImportance.DEFAULT,
      });
      channelReady = true;
    }
  }

  async function getPermissionStatus() {
    return notifications.getPermissionsAsync();
  }

  async function requestPermission() {
    await ensureChannel();
    const current = await getPermissionStatus();
    if (current.granted) return current;
    return notifications.requestPermissionsAsync();
  }

  async function cancelReminderNow() {
    const scheduled = await notifications.getAllScheduledNotificationsAsync();
    const reminders = scheduled.filter((item) => item.content?.data?.type === REMINDER_TYPE);
    await Promise.all(reminders.map((item) => notifications.cancelScheduledNotificationAsync(item.identifier)));
  }

  function cancelReminder() {
    return serialize(cancelReminderNow);
  }

  function scheduleReminderForSavedGame() {
    return serialize(async () => {
      const data = await loadAppData();
      const game = data.activeGame;
      if (!data.preferences.notificationsEnabled || !game?.id) {
        await cancelReminderNow();
        return null;
      }

      const permission = await getPermissionStatus();
      if (!permission.granted) {
        await cancelReminderNow();
        return null;
      }

      await ensureChannel();
      await cancelReminderNow();
      return notifications.scheduleNotificationAsync({
        content: {
          title: 'Continue your chess game',
          body: 'Your unfinished game is ready when you are.',
          data: { type: REMINDER_TYPE, gameId: game.id },
        },
        trigger: {
          type: notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: REMINDER_DELAY_SECONDS,
          repeats: false,
          ...(notifications.setNotificationChannelAsync ? { channelId: REMINDER_CHANNEL_ID } : {}),
        },
      });
    });
  }

  return { cancelReminder, getPermissionStatus, requestPermission, scheduleReminderForSavedGame };
}
