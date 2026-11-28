import { createServer } from 'node:http';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import authRoutes from './auth/routes.js';
import { config } from './config.js';
import { pool } from './db.js';
import { authenticate, handleError, notFound } from './middleware/authenticate.js';
import { attachGameSocket } from './realtime/game-socket.js';
import { createGamesRouter } from './routes/games.js';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: config.CORS_ORIGINS, credentials: true },
  maxHttpBufferSize: 64 * 1024,
  connectionStateRecovery: { maxDisconnectionDuration: 120_000, skipMiddlewares: false },
});

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: config.CORS_ORIGINS, credentials: true }));
app.use(express.json({ limit: '32kb' }));
app.use('/v1', rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
}));

app.get('/v1/health', async (_request, response, next) => {
  try {
    await pool.query('SELECT 1');
    return response.json({ ok: true, service: 'chess-service' });
  } catch (error) {
    return next(error);
  }
});

app.use('/v1/auth', authRoutes);
app.get('/v1/me', authenticate, async (request, response, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, email, display_name FROM users WHERE id = $1',
      [request.user.id],
    );
    if (!rows[0]) return response.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Account no longer exists.' } });
    return response.json({ user: { id: rows[0].id, email: rows[0].email, displayName: rows[0].display_name } });
  } catch (error) {
    return next(error);
  }
});

app.use('/v1/games', authenticate, createGamesRouter(io));
app.use(notFound);
app.use(handleError);

io.use((socket, next) => {
  try {
    const accessToken = socket.handshake.auth?.accessToken;
    if (typeof accessToken !== 'string') return next(new Error('UNAUTHORIZED'));
    const claims = jwt.verify(accessToken, config.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'chess-service',
      audience: 'chess-clients',
    });
    if (typeof claims === 'string' || typeof claims.sub !== 'string' || typeof claims.exp !== 'number') return next(new Error('UNAUTHORIZED'));
    socket.data.userId = claims.sub;
    socket.data.tokenExpiresAt = claims.exp * 1000;
    return next();
  } catch {
    return next(new Error('UNAUTHORIZED'));
  }
});

attachGameSocket(io);

io.on('connection', (socket) => {
  const remainingTokenLifetime = Math.max(0, socket.data.tokenExpiresAt - Date.now());
  const expiryTimer = setTimeout(() => socket.disconnect(true), remainingTokenLifetime);
  expiryTimer.unref();
  socket.once('disconnect', () => clearTimeout(expiryTimer));
});

httpServer.listen(config.PORT, config.HOST, () => {
  console.info(`Chess service listening on http://${config.HOST}:${config.PORT}`);
});

async function shutdown() {
  console.info('Shutting down Chess service');
  io.close(() => {
    pool.end().finally(() => process.exit(0));
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
