import { Router } from 'express';
import { z } from 'zod';
import { createGame, joinGame, listGames, readGameForPlayer, resignGame } from '../games/service.js';

const gameIdSchema = z.string().uuid();
const createSchema = z.object({
  initialMs: z.number().int().min(60_000).max(86_400_000).default(600_000),
  incrementMs: z.number().int().min(0).max(60_000).default(0),
}).strict();
const resignSchema = z.object({ expectedVersion: z.number().int().nonnegative() }).strict();
const gameErrorStatus = {
  GAME_NOT_FOUND: 404,
  NOT_A_PLAYER: 403,
  VERSION_CONFLICT: 409,
  GAME_OVER: 409,
  GAME_NOT_ACTIVE: 409,
  CLOCK_EXPIRED: 409,
};

function sendValidationError(response, parsed) {
  return response.status(400).json({
    error: {
      code: 'INVALID_REQUEST',
      message: 'Check the submitted fields and try again.',
      fields: parsed.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
    },
  });
}

export function createGamesRouter(io) {
  const router = Router();

  router.post('/', async (request, response, next) => {
    const parsed = createSchema.safeParse(request.body ?? {});
    if (!parsed.success) return sendValidationError(response, parsed);
    try {
      const game = await createGame(request.user.id, parsed.data);
      return response.status(201).json({ game });
    } catch (error) {
      return next(error);
    }
  });

  router.get('/', async (request, response, next) => {
    try {
      return response.json({ games: await listGames(request.user.id) });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/:gameId/join', async (request, response, next) => {
    const parsedId = gameIdSchema.safeParse(request.params.gameId);
    if (!parsedId.success) return response.status(400).json({ error: { code: 'INVALID_GAME_ID', message: 'Game id must be a UUID.' } });
    try {
      const game = await joinGame(parsedId.data, request.user.id, io);
      return response.json({ game });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/:gameId/resign', async (request, response, next) => {
    const parsedId = gameIdSchema.safeParse(request.params.gameId);
    if (!parsedId.success) return response.status(400).json({ error: { code: 'INVALID_GAME_ID', message: 'Game id must be a UUID.' } });
    const parsedBody = resignSchema.safeParse(request.body);
    if (!parsedBody.success) return sendValidationError(response, parsedBody);
    try {
      const result = await resignGame(request.user.id, parsedId.data, parsedBody.data.expectedVersion, io);
      return response.status(result.ok ? 200 : gameErrorStatus[result.error.code] ?? 400).json(result);
    } catch (error) {
      return next(error);
    }
  });

  router.get('/:gameId', async (request, response, next) => {
    const parsedId = gameIdSchema.safeParse(request.params.gameId);
    if (!parsedId.success) return response.status(400).json({ error: { code: 'INVALID_GAME_ID', message: 'Game id must be a UUID.' } });
    try {
      const game = await readGameForPlayer(parsedId.data, request.user.id);
      return response.json({ game });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
