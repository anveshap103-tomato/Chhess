import { randomInt, randomUUID } from 'node:crypto';
import { Chess } from 'chess.js';
import { prisma } from '../prisma.js';

const waiting = [];
const waitingByUser = new Map();
const activeGames = new Map();
const gameByUser = new Map();

function respond(acknowledge, value) {
  if (typeof acknowledge === 'function') acknowledge(value);
}

function snapshot(game) {
  return {
    gameId: game.id,
    status: game.status,
    fen: game.chess.fen(),
    pgn: game.chess.pgn(),
    turn: game.chess.turn() === 'w' ? 'white' : 'black',
    players: { white: game.white, black: game.black },
    lastMove: game.lastMove,
    check: game.chess.isCheck(),
    ...(game.result ?? {}),
  };
}

function clearGame(game) {
  activeGames.delete(game.id);
  gameByUser.delete(game.white.id);
  gameByUser.delete(game.black.id);
}

async function finishGame(io, game, { winnerId = null, loserId = null, endReason }) {
  if (game.status !== 'active' || game.ending) return false;
  game.ending = true;
  const room = `game:${game.id}`;
  try {
    await prisma.game.create({
      data: {
        id: game.id,
        whitePlayerId: game.white.id,
        blackPlayerId: game.black.id,
        winnerId,
        loserId,
        pgn: game.chess.pgn(),
        endReason,
      },
    });
    game.status = 'finished';
    game.result = { winnerId, loserId, endReason };
    io.to(room).emit('game:state', snapshot(game));
    io.to(room).emit('game:over', game.result);
    clearGame(game);
    return true;
  } catch (error) {
    game.ending = false;
    io.to(room).emit('game:error', { code: 'SAVE_FAILED', message: 'The game result could not be saved. Try again shortly.' });
    console.error('Could not save completed game', error);
    return false;
  }
}

function resultAfterMove(chess, moverId, opponentId) {
  if (chess.isCheckmate()) return { winnerId: moverId, loserId: opponentId, endReason: 'CHECKMATE' };
  if (chess.isStalemate()) return { winnerId: null, loserId: null, endReason: 'STALEMATE' };
  if (chess.isDraw()) return { winnerId: null, loserId: null, endReason: 'DRAW' };
  return null;
}

function leaveWaiting(socket) {
  const userId = socket.data.userId;
  if (waitingByUser.get(userId) !== socket.id) return;
  waitingByUser.delete(userId);
  const index = waiting.findIndex((entry) => entry.socketId === socket.id);
  if (index !== -1) waiting.splice(index, 1);
}

async function startGame(io, first, second) {
  const players = await prisma.user.findMany({
    where: { id: { in: [first.data.userId, second.data.userId] } },
    select: { id: true, username: true },
  });
  if (players.length !== 2) throw new Error('A matched account no longer exists.');

  const firstIsWhite = randomInt(2) === 0;
  const whitePlayer = players.find(({ id }) => id === (firstIsWhite ? first.data.userId : second.data.userId));
  const blackPlayer = players.find(({ id }) => id !== whitePlayer.id);
  const game = {
    id: randomUUID(),
    status: 'active',
    chess: new Chess(),
    white: whitePlayer,
    black: blackPlayer,
    lastMove: null,
    ending: false,
    result: null,
  };
  const room = `game:${game.id}`;
  activeGames.set(game.id, game);
  gameByUser.set(whitePlayer.id, game.id);
  gameByUser.set(blackPlayer.id, game.id);

  for (const socket of [first, second]) {
    socket.data.gameId = game.id;
    await socket.join(room);
  }
  io.to(room).emit('matchmaking:matched', snapshot(game));
}

function handleConnection(io, socket) {
  const userId = socket.data.userId;
  const activeGame = activeGames.get(gameByUser.get(userId));
  if (activeGame?.status === 'active') {
    socket.data.gameId = activeGame.id;
    socket.join(`game:${activeGame.id}`);
    socket.emit('game:state', snapshot(activeGame));
  }

  socket.on('matchmaking:join', async (_payload, acknowledge) => {
    if (gameByUser.has(userId)) return respond(acknowledge, { ok: false, error: 'GAME_IN_PROGRESS' });
    if (waitingByUser.get(userId) === socket.id) return respond(acknowledge, { ok: true, status: 'waiting' });
    const previous = waitingByUser.get(userId);
    if (previous) {
      const index = waiting.findIndex((entry) => entry.socketId === previous);
      if (index !== -1) waiting.splice(index, 1);
    }

    const index = waiting.findIndex((entry) => entry.socket.connected && entry.userId !== userId);
    if (index === -1) {
      waiting.push({ userId, socketId: socket.id, socket });
      waitingByUser.set(userId, socket.id);
      return respond(acknowledge, { ok: true, status: 'waiting' });
    }

    const opponent = waiting.splice(index, 1)[0];
    waitingByUser.delete(opponent.userId);
    waitingByUser.delete(userId);
    try {
      await startGame(io, opponent.socket, socket);
      return respond(acknowledge, { ok: true, status: 'matched' });
    } catch (error) {
      opponent.socket.emit('game:error', { code: 'MATCH_FAILED', message: 'A match could not be started. Try again.' });
      return respond(acknowledge, { ok: false, error: 'MATCH_FAILED' });
    }
  });

  socket.on('matchmaking:leave', (_payload, acknowledge) => {
    leaveWaiting(socket);
    respond(acknowledge, { ok: true });
  });

  socket.on('game:sync', (payload, acknowledge) => {
    const game = activeGames.get(payload?.gameId);
    if (!game || ![game.white.id, game.black.id].includes(userId)) {
      return respond(acknowledge, { ok: false, error: 'GAME_NOT_FOUND' });
    }
    socket.data.gameId = game.id;
    socket.join(`game:${game.id}`);
    const state = snapshot(game);
    respond(acknowledge, { ok: true, data: state });
    socket.emit('game:state', state);
  });

  socket.on('game:move', async (payload, acknowledge) => {
    const game = activeGames.get(payload?.gameId);
    if (!game || ![game.white.id, game.black.id].includes(userId)) return respond(acknowledge, { ok: false, error: 'GAME_NOT_FOUND' });
    if (game.status !== 'active' || game.ending) return respond(acknowledge, { ok: false, error: 'GAME_OVER' });
    const color = game.white.id === userId ? 'w' : 'b';
    if (game.chess.turn() !== color) return respond(acknowledge, { ok: false, error: 'NOT_YOUR_TURN' });
    const moveInput = payload?.move;
    if (!moveInput || !/^[a-h][1-8]$/.test(moveInput.from ?? '') || !/^[a-h][1-8]$/.test(moveInput.to ?? '')
      || (moveInput.promotion != null && !['q', 'r', 'b', 'n'].includes(moveInput.promotion))) {
      return respond(acknowledge, { ok: false, error: 'INVALID_MOVE' });
    }

    let move;
    try {
      move = game.chess.move({ from: moveInput.from, to: moveInput.to, ...(moveInput.promotion ? { promotion: moveInput.promotion } : {}) });
    } catch {
      return respond(acknowledge, { ok: false, error: 'ILLEGAL_MOVE' });
    }
    game.lastMove = { from: move.from, to: move.to, san: move.san, promotion: move.promotion ?? null };
    const state = snapshot(game);
    io.to(`game:${game.id}`).emit('game:state', state);
    respond(acknowledge, { ok: true, data: state });
    const result = resultAfterMove(game.chess, userId, game.white.id === userId ? game.black.id : game.white.id);
    if (result) await finishGame(io, game, result);
  });

  socket.on('game:resign', async (payload, acknowledge) => {
    const game = activeGames.get(payload?.gameId);
    if (!game || ![game.white.id, game.black.id].includes(userId)) return respond(acknowledge, { ok: false, error: 'GAME_NOT_FOUND' });
    const opponentId = game.white.id === userId ? game.black.id : game.white.id;
    const saved = await finishGame(io, game, { winnerId: opponentId, loserId: userId, endReason: 'RESIGNATION' });
    respond(acknowledge, saved ? { ok: true } : { ok: false, error: 'SAVE_FAILED' });
  });

  socket.on('disconnect', () => {
    leaveWaiting(socket);
  });
}

export function attachGameSocket(io) {
  io.on('connection', (socket) => handleConnection(io, socket));
}
