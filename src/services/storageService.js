import AsyncStorage from '@react-native-async-storage/async-storage';
import { createStorageService } from './storageServiceCore.js';

const storage = createStorageService(AsyncStorage);

export const {
  loadAppData,
  saveActiveGame,
  clearActiveGame,
  savePreferences,
  saveCompletedGame,
  discardUnreadableData,
} = storage;
