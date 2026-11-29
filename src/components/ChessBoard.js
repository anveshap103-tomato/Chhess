import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import ChessPiece from './ChessPiece';
import { getBoardSquare } from '../utils/boardOrientation';

export default function ChessBoard({
  board,
  selectedSquare,
  legalMoves = [],
  lastMove,
  checkedKingSquare,
  onSquarePress,
  disabled = false,
  orientation = 'white',
}) {
  const { width } = useWindowDimensions();
  const boardSize = Math.max(8, Math.min(width - 40, 520));
  const squareSize = boardSize / 8;

  return (
    <View style={styles.centered}>
      <View style={[styles.board, { width: boardSize, height: boardSize }]}>
        {Array.from({ length: 8 }, (_, rowIndex) => (
          <View key={`rank-${rowIndex}`} style={[styles.rank, { height: squareSize }]}>
            {Array.from({ length: 8 }, (_, columnIndex) => {
              const { square, boardRow, boardColumn } = getBoardSquare(rowIndex, columnIndex, orientation);
              const piece = board[boardRow][boardColumn];
              const rank = 8 - boardRow;
              const isLight = (rowIndex + columnIndex) % 2 === 0;
              const isSelected = square === selectedSquare;
              const isTarget = legalMoves.some((move) => move.to === square);
              const isLastMove = lastMove?.from === square || lastMove?.to === square;
              const isCheckedKing = checkedKingSquare === square;
              const pieceName = piece
                ? `${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}`
                : 'empty';

              return (
                <Pressable
                  accessibilityLabel={`${square}, ${pieceName}${isTarget ? ', legal destination' : ''}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected, disabled }}
                  disabled={disabled}
                  key={square}
                  onPress={() => onSquarePress(square)}
                  style={[
                    styles.square,
                    { width: squareSize, height: squareSize },
                    isLight ? styles.lightSquare : styles.darkSquare,
                    isLastMove && styles.lastMoveSquare,
                    isCheckedKing && styles.checkSquare,
                    isSelected && styles.selectedSquare,
                  ]}
                >
                  <ChessPiece piece={piece} size={squareSize} />
                  {isTarget && !piece && <View style={styles.moveDot} />}
                  {isTarget && piece && <View pointerEvents="none" style={styles.captureRing} />}
                  {columnIndex === 0 && (
                    <Text style={[styles.coordinate, isLight ? styles.lightCoordinate : styles.darkCoordinate]}>
                      {rank}
                    </Text>
                  )}
                  {rowIndex === 7 && (
                    <Text style={[styles.fileCoordinate, isLight ? styles.lightCoordinate : styles.darkCoordinate]}>
                      {square[0]}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { width: '100%', alignItems: 'center' },
  board: { overflow: 'hidden', borderRadius: 8, borderWidth: 2, borderColor: '#34473b', backgroundColor: '#34473b' },
  rank: { flexDirection: 'row' },
  square: { alignItems: 'center', justifyContent: 'center', position: 'relative' },
  lightSquare: { backgroundColor: '#f0e6d0' },
  darkSquare: { backgroundColor: '#789276' },
  lastMoveSquare: { backgroundColor: '#b8bd72' },
  checkSquare: { backgroundColor: '#d77a6c' },
  selectedSquare: { backgroundColor: '#d3d878' },
  moveDot: { position: 'absolute', width: '25%', aspectRatio: 1, borderRadius: 100, backgroundColor: 'rgba(32, 58, 42, 0.38)' },
  captureRing: { ...StyleSheet.absoluteFillObject, borderWidth: 4, borderColor: 'rgba(32, 58, 42, 0.38)', borderRadius: 100 },
  coordinate: { position: 'absolute', top: 2, left: 3, fontSize: 8, fontWeight: '800' },
  fileCoordinate: { position: 'absolute', bottom: 1, right: 3, fontSize: 8, fontWeight: '800' },
  lightCoordinate: { color: '#789276' },
  darkCoordinate: { color: '#f0e6d0' },
});
