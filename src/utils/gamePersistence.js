import { getGameState } from '../services/chessService.js';

export const STORAGE_KEY = '@offline-chess/data';
export const STORAGE_VERSION = 2;

export function createDefaultStore() {
  return {
    version: STORAGE_VERSION,
    activeGame: null,
    preferences: {
      playerColor: 'white',
      difficulty: 'medium',
      avatarUri: null,
      notificationsEnabled: false,
    },
    completedGames: [],
  };
}

function invalidStoredData(message) {
  const error = new Error(message);
  error.code = 'INVALID_SAVED_DATA';
  return error;
}

export function parseStoredData(raw) {
  if (raw === null || raw === undefined) return createDefaultStore();

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw invalidStoredData('Saved data is corrupted and was left unchanged.');
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw invalidStoredData('Saved data has an invalid format and was left unchanged.');
  }
  if (![1, STORAGE_VERSION].includes(data.version)) {
    throw invalidStoredData(`Saved data version ${String(data.version)} is not supported.`);
  }
  if (data.activeGame != null && (typeof data.activeGame !== 'object' || Array.isArray(data.activeGame))) {
    throw invalidStoredData('The saved unfinished game has an invalid format.');
  }
  if (data.completedGames != null && !Array.isArray(data.completedGames)) {
    throw invalidStoredData('Saved game history has an invalid format.');
  }
  const completedGames = data.completedGames ?? [];
  if (completedGames.some((game) => (
    !game || typeof game !== 'object' || Array.isArray(game)
    || typeof game.id !== 'string'
    || typeof game.mode !== 'string'
    || typeof game.completedAt !== 'string'
    || !Array.isArray(game.moves)
  ))) {
    throw invalidStoredData('A saved game in the history has an invalid format.');
  }

  const preferences = data.preferences && typeof data.preferences === 'object' ? data.preferences : {};
  return {
    version: STORAGE_VERSION,
    activeGame: data.activeGame ?? null,
    preferences: {
      playerColor: preferences.playerColor === 'black' ? 'black' : 'white',
      difficulty: ['easy', 'medium', 'hard'].includes(preferences.difficulty) ? preferences.difficulty : 'medium',
      avatarUri: typeof preferences.avatarUri === 'string' ? preferences.avatarUri : null,
      notificationsEnabled: preferences.notificationsEnabled === true,
    },
    completedGames,
  };
}

export function getMoveList(game) {
  return game.history({ verbose: true }).map(({ from, to, promotion }) => ({
    from,
    to,
    ...(promotion ? { promotion } : {}),
  }));
}

export function createActiveGameRecord(game, options) {
  return {
    id: options.id,
    mode: options.mode,
    playerColor: options.mode === 'computer' ? options.playerColor : null,
    difficulty: options.mode === 'computer' ? options.difficulty : null,
    fen: game.fen(),
    turn: game.turn(),
    moves: getMoveList(game),
    status: game.isGameOver() ? 'completed' : 'active',
    startedAt: options.startedAt,
    updatedAt: new Date().toISOString(),
  };
}

export function createCompletedGameRecord(game, options) {
  const state = getGameState(game);
  const winner = game.isCheckmate() ? (game.turn() === 'w' ? 'black' : 'white') : null;
  const result = winner ? `${winner}-win` : 'draw';

  return {
    id: options.id,
    mode: options.mode,
    winner,
    result,
    resultLabel: winner ? `${winner === 'white' ? 'White' : 'Black'} wins` : 'Draw',
    endReason: state.isCheckmate ? 'checkmate' : (state.drawReason ?? 'draw'),
    finalFen: game.fen(),
    moves: getMoveList(game),
    sanMoves: game.history(),
    completedAt: new Date().toISOString(),
  };
}
