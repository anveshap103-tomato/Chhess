import { verifyAccessToken } from '../auth/tokens.js';

export function authenticate(request, response, next) {
  const authorization = request.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return response.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Sign in to continue.' } });
  }

  try {
    const token = authorization.slice('Bearer '.length).trim();
    const payload = verifyAccessToken(token);
    request.user = { id: payload.sub };
    return next();
  } catch {
    return response.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Your session has expired. Sign in again.' } });
  }
}

export function notFound(request, response) {
  return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'The requested resource was not found.' } });
}

export function handleError(error, request, response, _next) {
  console.error('Chess service request failed', error);
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 600 ? error.status : 500;
  const message = status === 500 ? 'An unexpected server error occurred.' : error.message;
  return response.status(status).json({ error: { code: error.code ?? 'INTERNAL_ERROR', message } });
}
