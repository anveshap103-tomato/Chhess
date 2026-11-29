export const DIFFICULTY_SETTINGS = {
  easy: { elo: 1320, moveTime: 700 },
  medium: { elo: 1400, moveTime: 1200 },
  hard: { elo: 2000, moveTime: 1800 },
};

export function parseBestMove(line) {
  const match = /^bestmove\s+([a-h][1-8][a-h][1-8][qrbn]?|0000)(?:\s|$)/.exec(line.trim());
  if (!match || match[1] === '0000') return null;
  return {
    from: match[1].slice(0, 2),
    to: match[1].slice(2, 4),
    ...(match[1][4] ? { promotion: match[1][4] } : {}),
  };
}

export function bestMoveFailure(line) {
  const token = /^bestmove\s+(\S+)/.exec(String(line).trim())?.[1];
  if (token === '(none)' || token === '0000') {
    return 'Stockfish reported no legal move for this position.';
  }
  return `Stockfish returned an invalid bestmove response: ${String(line).trim() || '(empty)'}`;
}
