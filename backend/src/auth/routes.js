import { Router } from 'express';
import bcrypt from 'bcrypt';
import { prisma } from '../prisma.js';
import { signAccessToken } from './tokens.js';

const router = Router();
const usernamePattern = /^[a-zA-Z0-9_]{3,24}$/;

function credentials(body) {
  const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!usernamePattern.test(username) || password.length < 8 || Buffer.byteLength(password) > 72) return null;
  return { username, password };
}

function session(user) {
  return { token: signAccessToken(user.id), user: { id: user.id, username: user.username } };
}

router.post('/register', async (request, response, next) => {
  const input = credentials(request.body);
  if (!input) return response.status(400).json({ error: 'Use a 3–24 character username and a password of 8–72 bytes.' });

  try {
    const user = await prisma.user.create({
      data: { username: input.username, passwordHash: await bcrypt.hash(input.password, 10) },
    });
    return response.status(201).json(session(user));
  } catch (error) {
    if (error.code === 'P2002') return response.status(409).json({ error: 'That username is already taken.' });
    return next(error);
  }
});

router.post('/login', async (request, response, next) => {
  const input = credentials(request.body);
  if (!input) return response.status(400).json({ error: 'Enter a valid username and password.' });

  try {
    const user = await prisma.user.findUnique({ where: { username: input.username } });
    if (!user || !await bcrypt.compare(input.password, user.passwordHash)) {
      return response.status(401).json({ error: 'Username or password is incorrect.' });
    }
    return response.json(session(user));
  } catch (error) {
    return next(error);
  }
});

export default router;
