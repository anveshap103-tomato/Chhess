import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createNotificationService,
  REMINDER_CHANNEL_ID,
  REMINDER_DELAY_SECONDS,
  REMINDER_TYPE,
} from '../src/services/notificationServiceCore.js';

function createFakeNotifications() {
  const scheduled = [];
  let nextId = 1;
  const calls = { channels: [], permissionRequests: 0, events: [] };
  return {
    scheduled,
    calls,
    AndroidImportance: { DEFAULT: 3 },
    SchedulableTriggerInputTypes: { TIME_INTERVAL: 'timeInterval' },
    async setNotificationChannelAsync(id, options) { calls.events.push('channel'); calls.channels.push({ id, options }); },
    async getPermissionsAsync() { return { granted: true, canAskAgain: true }; },
    async requestPermissionsAsync() { calls.events.push('permission'); calls.permissionRequests += 1; return { granted: true }; },
    async getAllScheduledNotificationsAsync() { return [...scheduled]; },
    async cancelScheduledNotificationAsync(id) {
      const index = scheduled.findIndex((item) => item.identifier === id);
      if (index >= 0) scheduled.splice(index, 1);
    },
    async scheduleNotificationAsync(request) {
      const identifier = `reminder-${nextId++}`;
      scheduled.push({ identifier, content: request.content, trigger: request.trigger });
      return identifier;
    },
  };
}

test('schedules one local reminder for an unfinished game with a resume payload', async () => {
  const notifications = createFakeNotifications();
  const service = createNotificationService(notifications, async () => ({
    activeGame: { id: 'unfinished-1' },
    preferences: { notificationsEnabled: true },
  }));

  await Promise.all([service.scheduleReminderForSavedGame(), service.scheduleReminderForSavedGame()]);
  assert.equal(notifications.scheduled.length, 1);
  assert.deepEqual(notifications.scheduled[0].content.data, { type: REMINDER_TYPE, gameId: 'unfinished-1' });
  assert.equal(notifications.scheduled[0].trigger.seconds, REMINDER_DELAY_SECONDS);
  assert.equal(notifications.scheduled[0].trigger.channelId, REMINDER_CHANNEL_ID);
  const afterRestart = createNotificationService(notifications, async () => ({
    activeGame: { id: 'unfinished-1' },
    preferences: { notificationsEnabled: true },
  }));
  await afterRestart.scheduleReminderForSavedGame();
  assert.equal(notifications.scheduled.length, 1);
  assert.equal(notifications.calls.channels.length, 2);
});

test('creates the Android channel before asking for notification permission', async () => {
  const notifications = createFakeNotifications();
  notifications.getPermissionsAsync = async () => ({ granted: false, canAskAgain: true });
  const service = createNotificationService(notifications, async () => ({ activeGame: null, preferences: {} }));
  const permission = await service.requestPermission();
  assert.equal(permission.granted, true);
  assert.deepEqual(notifications.calls.events, ['channel', 'permission']);
});

test('cancels an old reminder when notifications are disabled or no game is saved', async () => {
  const notifications = createFakeNotifications();
  let enabled = true;
  let activeGame = { id: 'unfinished-1' };
  const service = createNotificationService(notifications, async () => ({
    activeGame,
    preferences: { notificationsEnabled: enabled },
  }));

  await service.scheduleReminderForSavedGame();
  enabled = false;
  await service.scheduleReminderForSavedGame();
  assert.equal(notifications.scheduled.length, 0);
  enabled = true;
  activeGame = null;
  await service.scheduleReminderForSavedGame();
  assert.equal(notifications.scheduled.length, 0);
});

test('does not request notification permission during reminder scheduling', async () => {
  const notifications = createFakeNotifications();
  const service = createNotificationService(notifications, async () => ({
    activeGame: { id: 'unfinished-1' },
    preferences: { notificationsEnabled: true },
  }));

  await service.scheduleReminderForSavedGame();
  assert.equal(notifications.calls.permissionRequests, 0);
});
