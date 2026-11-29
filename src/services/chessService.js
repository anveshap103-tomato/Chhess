import { Chess } from 'chess.js';

export function createChessGame(fen) {
  return fen ? new Chess(fen) : new Chess();
}

export function restoreChessGame(moves, expectedFen, expectedTurn) {
  if (!Array.isArray(moves)) throw new Error('The saved game has no valid move history.');
  const game = new Chess();

  try {
    for (const savedMove of moves) {
      if (!savedMove || typeof savedMove.from !== 'string' || typeof savedMove.to !== 'string') {
        throw new Error('A saved move is incomplete.');
      }
      const move = { from: savedMove.from, to: savedMove.to };
      if (savedMove.promotion) move.promotion = savedMove.promotion;
      game.move(move);
    }
  } catch (error) {
    throw new Error(`The saved move history is invalid: ${error.message}`);
  }

  if (expectedFen && game.fen() !== expectedFen) {
    throw new Error('The saved moves do not match the saved chess position.');
  }
  if (expectedTurn && game.turn() !== expectedTurn) {
    throw new Error('The saved turn does not match the saved chess position.');
  }
  return game;
}

export function getLegalMoves(game, square) {
  return game.moves({ square, verbose: true });
}

export function makeMove(game, move) {
  const input = { from: move.from, to: move.to };
  if (move.promotion) input.promotion = move.promotion;
  return game.move(input);
}

export function undoMove(game) {
  return game.undo();
}

export function restartGame(game) {
  game.reset();
  return getGameState(game);
}

export function getCapturedPieces(history, color) {
  return history
    .filter((move) => move.captured && (move.color === 'w' ? 'b' : 'w') === color)
    .map((move) => ({ color, type: move.captured }));
}

export function getGameState(game) {
  const history = game.history({ verbose: true });
  const turn = game.turn();
  const board = game.board();
  const checkedKing = game.isCheck()
    ? board.flat().find((piece) => piece?.type === 'k' && piece.color === turn)
    : null;
  const drawReason = game.isStalemate()
    ? 'stalemate'
    : game.isInsufficientMaterial()
      ? 'insufficient-material'
      : game.isThreefoldRepetition()
        ? 'threefold-repetition'
        : game.isDrawByFiftyMoves()
          ? 'fifty-move-rule'
          : game.isDraw()
            ? 'draw'
            : null;

  return {
    fen: game.fen(),
    board,
    turn,
    history,
    lastMove: history.length ? history[history.length - 1] : null,
    isCheck: game.isCheck(),
    checkedKingSquare: checkedKing?.square ?? null,
    isCheckmate: game.isCheckmate(),
    isStalemate: game.isStalemate(),
    isDraw: game.isDraw(),
    isGameOver: game.isGameOver(),
    drawReason,
  };
}
