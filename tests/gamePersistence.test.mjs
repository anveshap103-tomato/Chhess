import assert from 'node:assert/strict';
import test from 'node:test';
import { createChessGame, makeMove } from '../src/services/chessService.js';
import {
  createActiveGameRecord,
  createCompletedGameRecord,
  createDefaultStore,
  parseStoredData,
  STORAGE_KEY,
  STORAGE_VERSION,
} from '../src/utils/gamePersistence.js';
import { createStorageService } from '../src/services/storageServiceCore.js';

function createMemoryStorage(initialValue = null) {
  const values = new Map(initialValue === null ? [] : [[STORAGE_KEY, initialValue]]);
  return {
    values,
    async getItem(key) { return values.get(key) ?? null; },
    async setItem(key, value) { values.set(key, value); },
    async removeItem(key) { values.delete(key); },
  };
}

test('creates a default versioned store for a first install', () => {
  assert.deepEqual(parseStoredData(null), createDefaultStore());
  assert.equal(createDefaultStore().version, STORAGE_VERSION);
});

test('normalizes missing preferences while preserving saved history', () => {
  const result = parseStoredData(JSON.stringify({ version: STORAGE_VERSION, completedGames: [] }));
  assert.deepEqual(result.preferences, {
    playerColor: 'white', difficulty: 'medium', avatarUri: null, notificationsEnabled: false,
  });
  assert.equal(result.activeGame, null);
});

test('migrates Phase 5 preferences to the current storage version', () => {
  const result = parseStoredData(JSON.stringify({
    version: 1,
    activeGame: null,
    preferences: { playerColor: 'black', difficulty: 'hard' },
    completedGames: [],
  }));
  assert.equal(result.version, STORAGE_VERSION);
  assert.deepEqual(result.preferences, {
    playerColor: 'black', difficulty: 'hard', avatarUri: null, notificationsEnabled: false,
  });
});

test('reports malformed and unsupported saved data without deleting it', () => {
  const storage = createMemoryStorage('{bad json');
  assert.throws(() => parseStoredData('{bad json'), { code: 'INVALID_SAVED_DATA' });
  assert.throws(() => parseStoredData(JSON.stringify({ version: 99 })), /not supported/);
  assert.equal(storage.values.get(STORAGE_KEY), '{bad json');
});

test('serializes active game snapshots with replayable moves and metadata', () => {
  const game = createChessGame();
  makeMove(game, { from: 'e2', to: 'e4' });
  const record = createActiveGameRecord(game, {
    id: 'game-1', mode: 'computer', playerColor: 'black', difficulty: 'hard', startedAt: '2026-11-29T10:00:00.000Z',
  });

  assert.equal(record.fen, game.fen());
  assert.equal(record.turn, 'b');
  assert.deepEqual(record.moves, [{ from: 'e2', to: 'e4' }]);
  assert.equal(record.playerColor, 'black');
  assert.equal(record.difficulty, 'hard');
  assert.equal(record.status, 'active');
});

test('creates a completed result with move list and final position', () => {
  const game = createChessGame();
  for (const [from, to] of [['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4'], ['d8', 'h4']]) {
    makeMove(game, { from, to });
  }
  const result = createCompletedGameRecord(game, { id: 'mate-1', mode: 'local' });
  assert.equal(result.winner, 'black');
  assert.equal(result.result, 'black-win');
  assert.equal(result.endReason, 'checkmate');
  assert.deepEqual(result.sanMoves, ['f3', 'e5', 'g4', 'Qh4#']);
});

test('storage writes preferences, resumes a game, and records results without replacing history', async () => {
  const memory = createMemoryStorage();
  const storage = createStorageService(memory);
  const game = createChessGame();
  makeMove(game, { from: 'd2', to: 'd4' });
  const active = createActiveGameRecord(game, {
    id: 'active-1', mode: 'local', startedAt: '2026-11-29T10:00:00.000Z',
  });
  await Promise.all([
    storage.saveActiveGame(active),
    storage.savePreferences({ playerColor: 'black', difficulty: 'hard' }),
  ]);
  const loaded = await storage.loadAppData();
  assert.equal(loaded.activeGame.id, 'active-1');
  assert.equal(loaded.preferences.difficulty, 'hard');
  await storage.savePreferences({ avatarUri: 'file:///avatars/player.jpg' });
  assert.deepEqual((await storage.loadAppData()).preferences, {
    playerColor: 'black', difficulty: 'hard', avatarUri: 'file:///avatars/player.jpg', notificationsEnabled: false,
  });

  const completed = {
    id: 'active-1', mode: 'local', result: 'white-win',
    completedAt: '2026-11-29T10:10:00.000Z', moves: [],
  };
  await storage.saveCompletedGame(completed);
  await storage.saveCompletedGame(completed);
  const afterFinish = await storage.loadAppData();
  assert.equal(afterFinish.activeGame, null);
  assert.equal(afterFinish.completedGames.length, 1);
});

test('saves notification preference without erasing avatar or chess preferences', async () => {
  const storage = createStorageService(createMemoryStorage());
  await storage.savePreferences({ playerColor: 'black', difficulty: 'hard', avatarUri: 'file:///avatars/p.jpg' });
  await storage.savePreferences({ notificationsEnabled: true });
  assert.deepEqual((await storage.loadAppData()).preferences, {
    playerColor: 'black', difficulty: 'hard', avatarUri: 'file:///avatars/p.jpg', notificationsEnabled: true,
  });
});

test('rejects malformed completed history without rewriting it', () => {
  assert.throws(
    () => parseStoredData(JSON.stringify({ version: STORAGE_VERSION, completedGames: [null] })),
    { code: 'INVALID_SAVED_DATA' },
  );
});

test('refuses to replace another unfinished game until explicitly cleared', async () => {
  const storage = createStorageService(createMemoryStorage());
  await storage.saveActiveGame({ id: 'saved' });
  await assert.rejects(storage.saveActiveGame({ id: 'new' }), /explicitly discard/);
  assert.equal((await storage.loadAppData()).activeGame.id, 'saved');
  await storage.clearActiveGame('saved');
  await storage.saveActiveGame({ id: 'new' });
  assert.equal((await storage.loadAppData()).activeGame.id, 'new');
});
