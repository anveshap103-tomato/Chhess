import { createDefaultStore, parseStoredData, STORAGE_KEY } from '../utils/gamePersistence.js';

export function createStorageService(storage) {
  let writeQueue = Promise.resolve();

  async function readStore() {
    return parseStoredData(await storage.getItem(STORAGE_KEY));
  }

  function updateStore(update) {
    const operation = writeQueue.then(async () => {
      const current = await readStore();
      const next = update(current);
      await storage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
    writeQueue = operation.then(() => undefined, () => undefined);
    return operation;
  }

  return {
    async loadAppData() {
      await writeQueue;
      return readStore();
    },

    saveActiveGame(record) {
      return updateStore((store) => {
        const existingId = store.activeGame?.id;
        if (existingId && existingId !== record.id) {
          throw new Error('Another unfinished game is saved. Resume it or explicitly discard it before replacing it.');
        }
        return { ...store, activeGame: record };
      });
    },

    clearActiveGame(id) {
      return updateStore((store) => {
        if (id && store.activeGame?.id !== id) return store;
        return { ...store, activeGame: null };
      });
    },

    savePreferences(preferences) {
      return updateStore((store) => {
        const current = store.preferences;
        return {
          ...store,
          preferences: {
            ...current,
            playerColor: preferences.playerColor === 'black' || preferences.playerColor === 'white'
              ? preferences.playerColor
              : current.playerColor,
            difficulty: ['easy', 'medium', 'hard'].includes(preferences.difficulty)
              ? preferences.difficulty
              : current.difficulty,
            avatarUri: Object.prototype.hasOwnProperty.call(preferences, 'avatarUri')
              ? (typeof preferences.avatarUri === 'string' ? preferences.avatarUri : null)
              : current.avatarUri,
            notificationsEnabled: typeof preferences.notificationsEnabled === 'boolean'
              ? preferences.notificationsEnabled
              : current.notificationsEnabled,
          },
        };
      });
    },

    saveCompletedGame(record) {
      return updateStore((store) => ({
        ...store,
        activeGame: store.activeGame?.id === record.id ? null : store.activeGame,
        completedGames: [record, ...store.completedGames.filter((game) => game.id !== record.id)],
      }));
    },

    async discardUnreadableData() {
      await writeQueue;
      await storage.removeItem(STORAGE_KEY);
      return createDefaultStore();
    },
  };
}
