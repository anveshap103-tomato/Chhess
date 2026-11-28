import { createServer } from 'node:http';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import authRoutes from './auth/routes.js';
import { verifyAccessToken } from './auth/tokens.js';
import { config } from './config.js';
import { prisma } from './prisma.js';
import { authenticate, handleError, notFound } from './middleware/authenticate.js';
import { attachGameSocket } from './games/socket.js';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());

app.get('/api/health', async (_request, response, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return response.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

app.use('/api/auth', authRoutes);
app.get('/api/user/stats', authenticate, async (request, response, next) => {
  const userId = request.user.id;
  const player = { OR: [{ whitePlayerId: userId }, { blackPlayerId: userId }] };
  try {
    const [user, wins, losses, draws] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { username: true } }),
      prisma.game.count({ where: { winnerId: userId } }),
      prisma.game.count({ where: { loserId: userId } }),
      prisma.game.count({ where: { ...player, winnerId: null, loserId: null, endReason: { in: ['DRAW', 'STALEMATE'] } } }),
    ]);
    if (!user) return response.status(401).json({ error: 'Account no longer exists.' });
    return response.json({ username: user.username, wins, losses, draws });
  } catch (error) {
    return next(error);
  }
});

app.use(notFound);
app.use(handleError);

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.accessToken;
    if (typeof token !== 'string') return next(new Error('UNAUTHORIZED'));
    const claims = verifyAccessToken(token);
    socket.data.userId = claims.sub;
    socket.data.tokenExpiresAt = claims.exp * 1000;
    return next();
  } catch {
    return next(new Error('UNAUTHORIZED'));
  }
});

attachGameSocket(io);
io.on('connection', (socket) => {
  const timer = setTimeout(() => socket.disconnect(true), Math.max(0, socket.data.tokenExpiresAt - Date.now()));
  timer.unref();
  socket.once('disconnect', () => clearTimeout(timer));
});

httpServer.listen(config.PORT, '0.0.0.0', () => {
  console.info(`Chess backend listening on port ${config.PORT}`);
});

async function shutdown() {
  io.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
