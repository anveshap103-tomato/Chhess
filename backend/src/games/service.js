import { randomUUID } from 'node:crypto';
import { Chess } from 'chess.js';
import { pool } from '../db.js';

export class ChessServiceError extends Error {
  constructor(code, message, status = 400, data = undefined) {
    super(message);
    this.name = 'ChessServiceError';
    this.code = code;
    this.status = status;
    this.data = data;
  }
}

async function loadGame(client, gameId, { lock = false } = {}) {
  const result = await client.query(
    `SELECT g.*,
            white.display_name AS white_display_name,
            black.display_name AS black_display_name,
            floor(extract(epoch FROM now_data.sampled_at) * 1000)::bigint AS server_time_ms,
            CASE WHEN g.status = 'active' AND g.clock_updated_at IS NOT NULL
              THEN greatest(0, floor(extract(epoch FROM (now_data.sampled_at - g.clock_updated_at)) * 1000))::bigint
              ELSE 0::bigint
            END AS elapsed_ms
     FROM games g
     JOIN users white ON white.id = g.white_user_id
     LEFT JOIN users black ON black.id = g.black_user_id
     CROSS JOIN LATERAL (SELECT clock_timestamp() AS sampled_at) AS now_data
     WHERE g.id = $1
     ${lock ? 'FOR UPDATE OF g' : ''}`,
    [gameId],
  );
  return result.rows[0] ?? null;
}

function toSnapshot(game) {
  if (!game) return null;
  const elapsed = Number(game.elapsed_ms ?? 0);
  const whiteClock = Math.max(0, Number(game.white_ms) - (game.running_color === 'white' ? elapsed : 0));
  const blackClock = Math.max(0, Number(game.black_ms) - (game.running_color === 'black' ? elapsed : 0));

  return {
    gameId: game.id,
    version: Number(game.version),
    status: game.status,
    fen: game.fen,
    pgn: game.pgn,
    players: {
      white: { id: game.white_user_id, displayName: game.white_display_name },
      black: game.black_user_id ? { id: game.black_user_id, displayName: game.black_display_name } : null,
    },
    clock: {
      whiteMs: whiteClock,
      blackMs: blackClock,
      runningColor: game.running_color,
      serverTime: Number(game.server_time_ms),
    },
    result: game.result,
    termination: game.termination,
    lastMove: game.last_move,
  };
}

async function endOnTimeout(client, game) {
  if (game.status !== 'active') return false;
  const activeBalance = game.running_color === 'white' ? Number(game.white_ms) : Number(game.black_ms);
  if (Number(game.elapsed_ms) < activeBalance) return false;

  const result = game.running_color === 'white' ? '0-1' : '1-0';
  const clockColumn = game.running_color === 'white' ? 'white_ms' : 'black_ms';
  await client.query(
    `UPDATE games SET status = 'finished', result = $2, termination = 'timeout',
       ${clockColumn} = 0, running_color = NULL, clock_updated_at = NULL,
       version = version + 1, updated_at = clock_timestamp(), finished_at = clock_timestamp()
     WHERE id = $1`,
    [game.id, result],
  );
  return true;
}

async function loadSnapshot(client, gameId, { lock = true, settleTimeout = true } = {}) {
  let game = await loadGame(client, gameId, { lock });
  if (!game) return null;
  if (settleTimeout && await endOnTimeout(client, game)) {
    game = await loadGame(client, gameId, { lock: false });
  }
  return toSnapshot(game);
}

export async function readGameSnapshot(gameId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const snapshot = await loadSnapshot(client, gameId);
    await client.query('COMMIT');
    return snapshot;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function createGame(userId, { initialMs, incrementMs }) {
  const gameId = randomUUID();
  const fen = new Chess().fen();
  await pool.query(
    `INSERT INTO games (id, white_user_id, initial_ms, increment_ms, white_ms, black_ms, fen)
     VALUES ($1, $2, $3, $4, $3, $3, $5)`,
    [gameId, userId, initialMs, incrementMs, fen],
  );
  return readGameSnapshot(gameId);
}

export async function listGames(userId) {
  const { rows } = await pool.query(
    `SELECT id FROM games
     WHERE status IN ('waiting', 'active') AND (white_user_id = $1 OR black_user_id = $1)
     ORDER BY updated_at DESC LIMIT 50`,
    [userId],
  );
  const snapshots = await Promise.all(rows.map(({ id }) => readGameSnapshot(id)));
  return snapshots.filter(Boolean);
}

export async function readGameForPlayer(gameId, userId) {
  const game = await readGameSnapshot(gameId);
  if (!game) throw new ChessServiceError('GAME_NOT_FOUND', 'Game was not found.', 404);
  if (game.players.white.id !== userId && game.players.black?.id !== userId) {
    throw new ChessServiceError('NOT_A_PLAYER', 'You are not a player in this game.', 403);
  }
  return game;
}

export async function joinGame(gameId, userId, io) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const game = await loadGame(client, gameId, { lock: true });
    if (!game) throw new ChessServiceError('GAME_NOT_FOUND', 'Game was not found.', 404);
    if (game.white_user_id === userId) throw new ChessServiceError('CANNOT_JOIN_OWN_GAME', 'Join from another account.', 409);
    if (game.status !== 'waiting' || game.black_user_id) throw new ChessServiceError('GAME_UNAVAILABLE', 'This game is no longer waiting for a player.', 409);

    await client.query(
      `UPDATE games SET black_user_id = $2, status = 'active', running_color = 'white',
       clock_updated_at = clock_timestamp(), version = version + 1, updated_at = clock_timestamp()
       WHERE id = $1`,
      [gameId, userId],
    );
    const snapshot = await loadSnapshot(client, gameId, { lock: false, settleTimeout: false });
    await client.query('COMMIT');
    io.to(`game:${gameId}`).emit('game:state', snapshot);
    return snapshot;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

function gameResult(chess) {
  if (chess.isCheckmate()) {
    const winningColor = chess.turn() === 'w' ? 'b' : 'w';
    return { result: winningColor === 'w' ? '1-0' : '0-1', termination: 'checkmate' };
  }
  if (!chess.isDraw()) return { result: null, termination: null };
  if (chess.isStalemate()) return { result: '1/2-1/2', termination: 'stalemate' };
  if (chess.isInsufficientMaterial()) return { result: '1/2-1/2', termination: 'insufficient-material' };
  if (chess.isThreefoldRepetition()) return { result: '1/2-1/2', termination: 'threefold-repetition' };
  if (chess.isDrawByFiftyMoves()) return { result: '1/2-1/2', termination: 'fifty-move-rule' };
  return { result: '1/2-1/2', termination: 'draw' };
}

export async function submitMove(userId, command, io) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const priorCommand = await client.query(
      'SELECT game_id, actor_user_id, from_square, to_square, promotion FROM game_moves WHERE command_id = $1',
      [command.commandId],
    );
    if (priorCommand.rows[0]) {
      const prior = priorCommand.rows[0];
      const requestedPromotion = command.move.promotion ?? null;
      if (prior.game_id !== command.gameId || prior.actor_user_id !== userId
        || prior.from_square !== command.move.from || prior.to_square !== command.move.to
        || prior.promotion !== requestedPromotion) {
        throw new ChessServiceError('COMMAND_ID_REUSED', 'This command identifier has already been used.', 409);
      }
      const priorSnapshot = await loadSnapshot(client, command.gameId, { lock: true });
      await client.query('COMMIT');
      return { ok: true, data: priorSnapshot };
    }

    let game = await loadGame(client, command.gameId, { lock: true });
    if (!game) throw new ChessServiceError('GAME_NOT_FOUND', 'Game was not found.', 404);
    const playerColor = game.white_user_id === userId ? 'white' : game.black_user_id === userId ? 'black' : null;
    if (!playerColor) throw new ChessServiceError('NOT_A_PLAYER', 'You are not a player in this game.', 403);
    if (game.status === 'finished') throw new ChessServiceError('GAME_OVER', 'This game has ended.', 409, toSnapshot(game));
    if (game.status !== 'active') throw new ChessServiceError('GAME_NOT_ACTIVE', 'Wait for another player to join.', 409, toSnapshot(game));

    if (await endOnTimeout(client, game)) {
      game = await loadGame(client, command.gameId, { lock: false });
      const snapshot = toSnapshot(game);
      await client.query('COMMIT');
      io.to(`game:${command.gameId}`).emit('game:state', snapshot);
      return { ok: false, error: { code: 'CLOCK_EXPIRED', message: 'Your clock reached zero.' }, data: snapshot };
    }

    if (Number(game.version) !== command.expectedVersion) {
      const snapshot = toSnapshot(game);
      await client.query('COMMIT');
      return { ok: false, error: { code: 'VERSION_CONFLICT', message: 'Game state changed; sync and retry.' }, data: snapshot };
    }
    if (game.running_color !== playerColor) throw new ChessServiceError('NOT_YOUR_TURN', 'Wait for the other player to move.', 409, toSnapshot(game));

    const chess = new Chess();
    if (game.pgn) chess.loadPgn(game.pgn);
    if (chess.fen() !== game.fen) {
      throw new ChessServiceError('GAME_STATE_INVALID', 'The saved move history does not match the current position.', 500);
    }
    let move;
    try {
      const moveInput = { from: command.move.from, to: command.move.to };
      if (command.move.promotion) moveInput.promotion = command.move.promotion;
      move = chess.move(moveInput);
    } catch {
      throw new ChessServiceError('ILLEGAL_MOVE', 'That move is not legal in the current position.', 400);
    }

    const elapsed = Number(game.elapsed_ms);
    const activeBalance = playerColor === 'white' ? Number(game.white_ms) : Number(game.black_ms);
    const newBalance = Math.max(0, activeBalance - elapsed) + Number(game.increment_ms);
    const whiteMs = playerColor === 'white' ? newBalance : Number(game.white_ms);
    const blackMs = playerColor === 'black' ? newBalance : Number(game.black_ms);
    const result = gameResult(chess);
    const runningColor = result.result ? null : playerColor === 'white' ? 'black' : 'white';
    const lastMove = { from: move.from, to: move.to, san: move.san, promotion: move.promotion ?? null };
    const nextVersion = Number(game.version) + 1;

    await client.query(
      `UPDATE games SET fen = $2, pgn = $3, last_move = $4, white_ms = $5, black_ms = $6,
         running_color = $7, clock_updated_at = CASE WHEN $7::text IS NULL THEN NULL ELSE clock_timestamp() END,
         status = CASE WHEN $8::text IS NULL THEN 'active' ELSE 'finished' END,
         result = $8, termination = $9, version = $10, updated_at = clock_timestamp(),
         finished_at = CASE WHEN $8::text IS NULL THEN NULL ELSE clock_timestamp() END
       WHERE id = $1`,
      [command.gameId, chess.fen(), chess.pgn(), JSON.stringify(lastMove), whiteMs, blackMs, runningColor, result.result, result.termination, nextVersion],
    );
    await client.query(
      `INSERT INTO game_moves (game_id, version, command_id, actor_user_id, from_square, to_square, promotion, san, fen_after, pgn_after)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [command.gameId, nextVersion, command.commandId, userId, move.from, move.to, move.promotion ?? null, move.san, chess.fen(), chess.pgn()],
    );

    const snapshot = await loadSnapshot(client, command.gameId, { lock: false, settleTimeout: false });
    await client.query('COMMIT');
    io.to(`game:${command.gameId}`).emit('game:state', snapshot);
    return { ok: true, data: snapshot };
  } catch (error) {
    await client.query('ROLLBACK');
    if (error instanceof ChessServiceError) {
      return { ok: false, error: { code: error.code, message: error.message }, ...(error.data ? { data: error.data } : {}) };
    }
    if (error.code === '23505') {
      return { ok: false, error: { code: 'COMMAND_ID_REUSED', message: 'This command identifier has already been used.' } };
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function resignGame(userId, gameId, expectedVersion, io) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let game = await loadGame(client, gameId, { lock: true });
    if (!game) throw new ChessServiceError('GAME_NOT_FOUND', 'Game was not found.', 404);
    const playerColor = game.white_user_id === userId ? 'white' : game.black_user_id === userId ? 'black' : null;
    if (!playerColor) throw new ChessServiceError('NOT_A_PLAYER', 'You are not a player in this game.', 403);
    if (game.status === 'finished') throw new ChessServiceError('GAME_OVER', 'This game has ended.', 409, toSnapshot(game));
    if (game.status !== 'active') throw new ChessServiceError('GAME_NOT_ACTIVE', 'Wait for another player to join.', 409, toSnapshot(game));

    if (await endOnTimeout(client, game)) {
      game = await loadGame(client, gameId, { lock: false });
      const snapshot = toSnapshot(game);
      await client.query('COMMIT');
      io.to(`game:${gameId}`).emit('game:state', snapshot);
      return { ok: false, error: { code: 'CLOCK_EXPIRED', message: 'Your clock reached zero.' }, data: snapshot };
    }
    if (Number(game.version) !== expectedVersion) {
      const snapshot = toSnapshot(game);
      await client.query('COMMIT');
      return { ok: false, error: { code: 'VERSION_CONFLICT', message: 'Game state changed; sync and retry.' }, data: snapshot };
    }

    const result = playerColor === 'white' ? '0-1' : '1-0';
    await client.query(
      `UPDATE games SET status = 'finished', result = $2, termination = 'resignation',
       running_color = NULL, clock_updated_at = NULL, version = version + 1,
       updated_at = clock_timestamp(), finished_at = clock_timestamp()
       WHERE id = $1`,
      [gameId, result],
    );
    const snapshot = await loadSnapshot(client, gameId, { lock: false, settleTimeout: false });
    await client.query('COMMIT');
    io.to(`game:${gameId}`).emit('game:state', snapshot);
    return { ok: true, data: snapshot };
  } catch (error) {
    await client.query('ROLLBACK');
    if (error instanceof ChessServiceError) {
      return { ok: false, error: { code: error.code, message: error.message }, ...(error.data ? { data: error.data } : {}) };
    }
    throw error;
  } finally {
    client.release();
  }
}
