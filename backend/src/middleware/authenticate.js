import { verifyAccessToken } from '../auth/tokens.js';

export function authenticate(request, response, next) {
  const token = request.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return response.status(401).json({ error: 'Sign in to continue.' });
  try {
    request.user = { id: verifyAccessToken(token).sub };
    return next();
  } catch {
    return response.status(401).json({ error: 'Your session has expired. Sign in again.' });
  }
}

export function notFound(_request, response) {
  return response.status(404).json({ error: 'The requested route was not found.' });
}

export function handleError(error, _request, response, _next) {
  console.error('Backend request failed', error);
  return response.status(500).json({ error: 'An unexpected server error occurred.' });
}
