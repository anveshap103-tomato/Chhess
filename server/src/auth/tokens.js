import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';

const accessTokenLifetime = 15 * 60;
const refreshTokenLifetimeDays = 30;
const tokenIssuer = 'chess-service';
const tokenAudience = 'chess-clients';

export function createRefreshToken() {
  return randomBytes(32).toString('base64url');
}

export function hashRefreshToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function signAccessToken(userId) {
  return jwt.sign({}, config.JWT_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    issuer: tokenIssuer,
    audience: tokenAudience,
    expiresIn: accessTokenLifetime,
  });
}

export function verifyAccessToken(token) {
  const payload = jwt.verify(token, config.JWT_SECRET, {
    algorithms: ['HS256'],
    issuer: tokenIssuer,
    audience: tokenAudience,
  });
  if (typeof payload === 'string' || typeof payload.sub !== 'string') throw new Error('Invalid access token');
  return payload;
}

export function tokenLifetimes() {
  return {
    accessTokenExpiresIn: accessTokenLifetime,
    refreshTokenExpiresIn: refreshTokenLifetimeDays * 24 * 60 * 60,
  };
}

export function refreshExpiryInterval() {
  return `${refreshTokenLifetimeDays} days`;
}
