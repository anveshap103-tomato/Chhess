import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export function signAccessToken(userId) {
  return jwt.sign({}, config.JWT_SECRET, { subject: userId, expiresIn: '7d' });
}

export function verifyAccessToken(token) {
  const payload = jwt.verify(token, config.JWT_SECRET);
  if (typeof payload === 'string' || typeof payload.sub !== 'string') throw new Error('Invalid token');
  return payload;
}
