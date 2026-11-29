import test from 'node:test';
import assert from 'node:assert/strict';
import { bestMoveFailure, DIFFICULTY_SETTINGS, parseBestMove } from '../src/utils/uciProtocol.js';

test('parses ordinary UCI bestmove responses', () => {
  assert.deepEqual(parseBestMove('bestmove e7e5'), { from: 'e7', to: 'e5' });
});

test('parses promotion suffixes from UCI moves', () => {
  assert.deepEqual(parseBestMove('bestmove a7a8q ponder h2h4'), { from: 'a7', to: 'a8', promotion: 'q' });
});

test('rejects no-move and malformed engine responses', () => {
  assert.equal(parseBestMove('bestmove 0000'), null);
  assert.equal(parseBestMove('bestmove e9e5'), null);
  assert.equal(parseBestMove('info depth 12'), null);
});

test('distinguishes terminal no-move responses from malformed UCI output', () => {
  assert.match(bestMoveFailure('bestmove 0000'), /no legal move/);
  assert.match(bestMoveFailure('bestmove e2e'), /invalid bestmove response/);
});

test('difficulty levels map to Stockfish supported strength settings', () => {
  assert.deepEqual(Object.keys(DIFFICULTY_SETTINGS), ['easy', 'medium', 'hard']);
  assert.deepEqual(Object.values(DIFFICULTY_SETTINGS).map(({ elo }) => elo), [1320, 1400, 2000]);
  assert.equal(new Set(Object.values(DIFFICULTY_SETTINGS).map(({ elo }) => elo)).size, 3);
});
