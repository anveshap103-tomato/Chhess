import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createChessGame,
  getCapturedPieces,
  getGameState,
  getLegalMoves,
  makeMove,
  restoreChessGame,
  restartGame,
  undoMove,
} from '../src/services/chessService.js';
import { getBoardSquare } from '../src/utils/boardOrientation.js';

function play(game, from, to, promotion) {
  return makeMove(game, { from, to, ...(promotion ? { promotion } : {}) });
}

test('allows a normal pawn move and changes the turn', () => {
  const game = createChessGame();
  const startingFen = game.fen();
  const move = play(game, 'e2', 'e3');
  assert.equal(move.san, 'e3');
  assert.notEqual(game.fen(), startingFen);
  assert.equal(game.turn(), 'b');
});

test('allows a pawn double-step from its starting square', () => {
  const game = createChessGame();
  assert.equal(play(game, 'e2', 'e4').san, 'e4');
  assert.equal(game.get('e4').type, 'p');
});

test('rejects an invalid pawn move without changing the position', () => {
  const game = createChessGame();
  const startingFen = game.fen();
  assert.throws(() => play(game, 'e2', 'e5'));
  assert.equal(game.fen(), startingFen);
});

test('allows a knight move', () => {
  const game = createChessGame();
  assert.equal(play(game, 'g1', 'f3').san, 'Nf3');
  assert.equal(game.get('f3').type, 'n');
});

test('allows a bishop move', () => {
  const game = createChessGame('4k3/8/8/8/8/8/8/2B1K3 w - - 0 1');
  assert.equal(play(game, 'c1', 'h6').san, 'Bh6');
});

test('allows a rook move', () => {
  const game = createChessGame('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
  assert.equal(play(game, 'a1', 'a8').san, 'Ra8+');
});

test('allows a queen move', () => {
  const game = createChessGame('4k3/8/8/8/8/8/8/3QK3 w - - 0 1');
  assert.equal(play(game, 'd1', 'd7').san, 'Qd7+');
});

test('allows a king move', () => {
  const game = createChessGame('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
  assert.equal(play(game, 'e1', 'd1').san, 'Kd1');
});

test('allows captures and reports the captured piece', () => {
  const game = createChessGame();
  play(game, 'e2', 'e4');
  play(game, 'd7', 'd5');
  const move = play(game, 'e4', 'd5');
  assert.equal(move.captured, 'p');
  assert.deepEqual(game.get('d5'), { color: 'w', type: 'p' });
});

test('prevents a pinned piece from exposing its king to check', () => {
  const game = createChessGame('k3r3/8/8/8/8/8/4R3/4K3 w - - 0 1');
  const startingFen = game.fen();
  assert.throws(() => play(game, 'e2', 'f2'));
  assert.equal(game.fen(), startingFen);
});

test('detects check and identifies the checked king square', () => {
  const game = createChessGame('4k3/8/8/8/8/8/4R3/4K3 b - - 0 1');
  const state = getGameState(game);
  assert.equal(state.isCheck, true);
  assert.equal(state.checkedKingSquare, 'e8');
});

test('detects checkmate and the winning side after Fool’s Mate', () => {
  const game = createChessGame();
  play(game, 'f2', 'f3');
  play(game, 'e7', 'e5');
  play(game, 'g2', 'g4');
  assert.equal(play(game, 'd8', 'h4').san, 'Qh4#');
  assert.equal(game.isCheckmate(), true);
  assert.equal(game.turn(), 'w');
});

test('detects stalemate', () => {
  const game = createChessGame('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  const state = getGameState(game);
  assert.equal(state.isStalemate, true);
  assert.equal(state.drawReason, 'stalemate');
});

test('supports kingside castling', () => {
  const game = createChessGame('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  assert.equal(play(game, 'e1', 'g1').san, 'O-O');
  assert.equal(game.get('f1').type, 'r');
});

test('supports queenside castling', () => {
  const game = createChessGame('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  assert.equal(play(game, 'e1', 'c1').san, 'O-O-O');
  assert.equal(game.get('d1').type, 'r');
});

test('supports en passant', () => {
  const game = createChessGame();
  play(game, 'e2', 'e4');
  play(game, 'a7', 'a6');
  play(game, 'e4', 'e5');
  play(game, 'd7', 'd5');
  const move = play(game, 'e5', 'd6');
  assert.equal(move.flags.includes('e'), true);
  assert.equal(game.get('d5'), undefined);
  assert.deepEqual(game.get('d6'), { color: 'w', type: 'p' });
});

test('supports each chosen pawn promotion piece', () => {
  for (const piece of ['q', 'r', 'b', 'n']) {
    const game = createChessGame('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
    assert.equal(play(game, 'a7', 'a8', piece).promotion, piece);
    assert.deepEqual(game.get('a8'), { color: 'w', type: piece });
  }
});

test('undo restores the previous board, history, and turn', () => {
  const game = createChessGame();
  const initialFen = game.fen();
  play(game, 'e2', 'e4');
  const undone = undoMove(game);
  assert.equal(undone.san, 'e4');
  assert.equal(game.fen(), initialFen);
  assert.equal(game.history().length, 0);
  assert.equal(game.turn(), 'w');
});

test('restart restores the initial position and clears the history', () => {
  const game = createChessGame();
  play(game, 'e2', 'e4');
  play(game, 'e7', 'e5');
  const state = restartGame(game);
  assert.equal(state.fen, createChessGame().fen());
  assert.equal(state.history.length, 0);
  assert.equal(state.turn, 'w');
});

test('restores a saved game by replaying moves and verifies its FEN and turn', () => {
  const original = createChessGame();
  play(original, 'e2', 'e4');
  play(original, 'e7', 'e5');
  play(original, 'g1', 'f3');
  const moves = original.history({ verbose: true }).map(({ from, to, promotion }) => ({ from, to, promotion }));

  const restored = restoreChessGame(moves, original.fen(), original.turn());
  assert.equal(restored.fen(), original.fen());
  assert.deepEqual(restored.history(), original.history());
  assert.equal(restored.turn(), original.turn());
  assert.equal(undoMove(restored).san, 'Nf3');
});

test('rejects invalid or inconsistent saved game data', () => {
  assert.throws(() => restoreChessGame([{ from: 'e2', to: 'e5' }]), /history is invalid/);
  assert.throws(() => restoreChessGame([{ from: 'e2', to: 'e4' }], 'invalid-fen'), /do not match/);
  assert.throws(() => restoreChessGame([], undefined, 'b'), /turn does not match/);
});

test('detects insufficient-material draws', () => {
  const game = createChessGame('4k3/8/8/8/8/8/8/4K2B w - - 0 1');
  assert.equal(game.isInsufficientMaterial(), true);
  assert.equal(getGameState(game).drawReason, 'insufficient-material');
});

test('detects threefold-repetition draws', () => {
  const game = createChessGame();
  for (let repetition = 0; repetition < 2; repetition += 1) {
    play(game, 'g1', 'f3');
    play(game, 'g8', 'f6');
    play(game, 'f3', 'g1');
    play(game, 'f6', 'g8');
  }
  assert.equal(game.isThreefoldRepetition(), true);
  assert.equal(getGameState(game).drawReason, 'threefold-repetition');
});

test('detects the fifty-move rule', () => {
  const game = createChessGame('4k2r/8/8/8/8/8/8/R3K3 w - - 100 51');
  play(game, 'a1', 'a2');
  assert.equal(game.isDrawByFiftyMoves(), true);
  assert.equal(getGameState(game).drawReason, 'fifty-move-rule');
});

test('snapshots stay synchronized with the engine after move, undo, and restart', () => {
  const game = createChessGame();
  const assertSynchronized = () => {
    const state = getGameState(game);
    assert.equal(state.fen, game.fen());
    assert.deepEqual(state.board, game.board());
    assert.deepEqual(state.history.map(({ san }) => san), game.history());
    assert.equal(state.turn, game.turn());
  };

  assertSynchronized();
  play(game, 'e2', 'e4');
  assertSynchronized();
  play(game, 'e7', 'e5');
  assertSynchronized();
  undoMove(game);
  assertSynchronized();
  restartGame(game);
  assertSynchronized();
});

test('provides only chess.js legal moves for the selected square', () => {
  const game = createChessGame();
  const destinations = getLegalMoves(game, 'e2').map(({ to }) => to).sort();
  assert.deepEqual(destinations, ['e3', 'e4']);
});

test('alternates turns from White to Black and back to White', () => {
  const game = createChessGame();
  assert.equal(getGameState(game).turn, 'w');
  play(game, 'e2', 'e4');
  assert.equal(getGameState(game).turn, 'b');
  play(game, 'e7', 'e5');
  assert.equal(getGameState(game).turn, 'w');
});

test('board orientation maps screen squares to the same engine position', () => {
  const game = createChessGame();
  const initialFen = game.fen();
  assert.equal(getBoardSquare(7, 4, 'white').square, 'e1');
  assert.equal(getBoardSquare(7, 3, 'black').square, 'e8');
  assert.equal(getBoardSquare(6, 3, 'black').square, 'e7');
  assert.equal(getBoardSquare(0, 4, 'black').square, 'd1');
  assert.equal(game.fen(), initialFen);
});

test('captured pieces come from move history and return after undo or restart', () => {
  const game = createChessGame();
  play(game, 'e2', 'e4');
  play(game, 'd7', 'd5');
  play(game, 'e4', 'd5');

  let state = getGameState(game);
  assert.deepEqual(getCapturedPieces(state.history, 'b'), [{ color: 'b', type: 'p' }]);
  assert.deepEqual(getCapturedPieces(state.history, 'w'), []);

  undoMove(game);
  state = getGameState(game);
  assert.deepEqual(getCapturedPieces(state.history, 'b'), []);

  play(game, 'e4', 'd5');
  state = restartGame(game);
  assert.deepEqual(getCapturedPieces(state.history, 'b'), []);
});

test('checkmate locks legal moves and restart starts a fresh game', () => {
  const game = createChessGame();
  play(game, 'f2', 'f3');
  play(game, 'e7', 'e5');
  play(game, 'g2', 'g4');
  play(game, 'd8', 'h4');
  assert.equal(getGameState(game).isGameOver, true);
  assert.deepEqual(getLegalMoves(game, 'e2'), []);
  const restarted = restartGame(game);
  assert.equal(restarted.isGameOver, false);
  assert.equal(restarted.turn, 'w');
});
