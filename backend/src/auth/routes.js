import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { pool } from '../db.js';
import { hashPassword, verifyPassword } from './passwords.js';
import { createRefreshToken, hashRefreshToken, refreshExpiryInterval, signAccessToken, tokenLifetimes } from './tokens.js';

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many sign-in attempts. Try again later.' } },
});

const registrationSchema = z.object({
  email: z.string().trim().email().max(320).transform((email) => email.toLowerCase()),
  password: z.string().min(10).max(128),
  displayName: z.string().trim().min(1).max(40),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(320).transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(128),
});

const refreshSchema = z.object({ refreshToken: z.string().min(32).max(128) });
const dummyHash = hashPassword('not-a-real-player-password');

function sendValidationError(response, parsed) {
  return response.status(400).json({
    error: {
      code: 'INVALID_REQUEST',
      message: 'Check the submitted fields and try again.',
      fields: parsed.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
    },
  });
}

async function issueSession(queryable, user) {
  const refreshToken = createRefreshToken();
  await queryable.query(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, now() + $3::interval)',
    [user.id, hashRefreshToken(refreshToken), refreshExpiryInterval()],
  );

  return {
    accessToken: signAccessToken(user.id),
    refreshToken,
    ...tokenLifetimes(),
    user: { id: user.id, email: user.email, displayName: user.display_name },
  };
}

router.post('/register', authLimiter, async (request, response, next) => {
  const parsed = registrationSchema.safeParse(request.body);
  if (!parsed.success) return sendValidationError(response, parsed);

  const { email, password, displayName } = parsed.data;
  const passwordHash = await hashPassword(password);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'INSERT INTO users (email, display_name, password_hash) VALUES ($1, $2, $3) RETURNING id, email, display_name',
      [email, displayName, passwordHash],
    );
    const session = await issueSession(client, rows[0]);
    await client.query('COMMIT');
    return response.status(201).json(session);
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') {
      return response.status(409).json({ error: { code: 'EMAIL_IN_USE', message: 'An account with that email already exists.' } });
    }
    return next(error);
  } finally {
    client.release();
  }
});

router.post('/login', authLimiter, async (request, response, next) => {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) return sendValidationError(response, parsed);

  try {
    const { rows } = await pool.query(
      'SELECT id, email, display_name, password_hash FROM users WHERE email = $1',
      [parsed.data.email],
    );
    const user = rows[0];
    const passwordHash = user?.password_hash ?? await dummyHash;
    const passwordMatches = await verifyPassword(parsed.data.password, passwordHash);
    if (!user || !passwordMatches) {
      return response.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' } });
    }

    return response.json(await issueSession(pool, user));
  } catch (error) {
    return next(error);
  }
});

router.post('/refresh', authLimiter, async (request, response, next) => {
  const parsed = refreshSchema.safeParse(request.body);
  if (!parsed.success) return sendValidationError(response, parsed);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `SELECT rt.id AS refresh_id, u.id, u.email, u.display_name
       FROM refresh_tokens rt
       JOIN users u ON u.id = rt.user_id
       WHERE rt.token_hash = $1 AND rt.revoked_at IS NULL AND rt.expires_at > now()
       FOR UPDATE OF rt`,
      [hashRefreshToken(parsed.data.refreshToken)],
    );

    if (!rows[0]) {
      await client.query('ROLLBACK');
      return response.status(401).json({ error: { code: 'INVALID_REFRESH_TOKEN', message: 'Your session has expired. Sign in again.' } });
    }

    await client.query('UPDATE refresh_tokens SET revoked_at = now() WHERE id = $1', [rows[0].refresh_id]);
    const session = await issueSession(client, rows[0]);
    await client.query('COMMIT');
    return response.json(session);
  } catch (error) {
    await client.query('ROLLBACK');
    return next(error);
  } finally {
    client.release();
  }
});

router.post('/logout', async (request, response, next) => {
  const parsed = refreshSchema.safeParse(request.body);
  if (!parsed.success) return sendValidationError(response, parsed);

  try {
    await pool.query(
      'UPDATE refresh_tokens SET revoked_at = COALESCE(revoked_at, now()) WHERE token_hash = $1',
      [hashRefreshToken(parsed.data.refreshToken)],
    );
    return response.status(204).end();
  } catch (error) {
    return next(error);
  }
});

export default router;
