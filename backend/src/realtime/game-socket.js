import { z } from 'zod';
import { ChessServiceError, readGameForPlayer, resignGame, submitMove } from '../games/service.js';

const squareSchema = z.string().regex(/^[a-h][1-8]$/);
const syncSchema = z.object({ gameId: z.string().uuid() }).strict();
const moveSchema = z.object({
  gameId: z.string().uuid(),
  expectedVersion: z.number().int().nonnegative(),
  commandId: z.string().uuid(),
  move: z.object({
    from: squareSchema,
    to: squareSchema,
    promotion: z.enum(['q', 'r', 'b', 'n']).nullable().optional(),
  }).strict(),
}).strict();
const resignSchema = z.object({
  gameId: z.string().uuid(),
  expectedVersion: z.number().int().nonnegative(),
}).strict();

function invalidPayload() {
  return { ok: false, error: { code: 'INVALID_COMMAND', message: 'The game command has an invalid shape.' } };
}

function describeError(error) {
  if (error instanceof ChessServiceError) {
    return {
      ok: false,
      error: { code: error.code, message: error.message },
      ...(error.data ? { data: error.data } : {}),
    };
  }
  return { ok: false, error: { code: 'SERVER_ERROR', message: 'The game update failed. Sync and try again.' } };
}

export function attachGameSocket(io) {
  io.on('connection', (socket) => {
    const respond = (acknowledge, payload) => {
      if (typeof acknowledge === 'function') acknowledge(payload);
      else socket.emit('game:error', payload);
    };

    socket.on('game:sync', async (payload, acknowledge) => {
      const parsed = syncSchema.safeParse(payload);
      if (!parsed.success) return respond(acknowledge, invalidPayload());
      try {
        await readGameForPlayer(parsed.data.gameId, socket.data.userId);
        await socket.join(`game:${parsed.data.gameId}`);
        const game = await readGameForPlayer(parsed.data.gameId, socket.data.userId);
        io.to(`game:${parsed.data.gameId}`).emit('game:state', game);
        return respond(acknowledge, { ok: true, data: game });
      } catch (error) {
        return respond(acknowledge, describeError(error));
      }
    });

    socket.on('game:move', async (payload, acknowledge) => {
      const parsed = moveSchema.safeParse(payload);
      if (!parsed.success) return respond(acknowledge, invalidPayload());
      try {
        const result = await submitMove(socket.data.userId, parsed.data, io);
        return respond(acknowledge, result);
      } catch (error) {
        return respond(acknowledge, describeError(error));
      }
    });

    socket.on('game:resign', async (payload, acknowledge) => {
      const parsed = resignSchema.safeParse(payload);
      if (!parsed.success) return respond(acknowledge, invalidPayload());
      try {
        const result = await resignGame(socket.data.userId, parsed.data.gameId, parsed.data.expectedVersion, io);
        return respond(acknowledge, result);
      } catch (error) {
        return respond(acknowledge, describeError(error));
      }
    });
  });
}
