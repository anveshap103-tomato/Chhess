import { StyleSheet, Text } from 'react-native';

const glyphs = {
  wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
  bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
};

export default function ChessPiece({ piece, size }) {
  if (!piece) return null;

  const color = piece.color === 'w' ? 'w' : 'b';
  return (
    <Text
      accessible={false}
      allowFontScaling={false}
      style={[
        styles.piece,
        { fontSize: size * 0.72, lineHeight: size * 0.9 },
        color === 'w' ? styles.whitePiece : styles.blackPiece,
      ]}
    >
      {glyphs[`${color}${piece.type}`]}
    </Text>
  );
}

const styles = StyleSheet.create({
  piece: { textAlign: 'center', includeFontPadding: false },
  whitePiece: {
    color: '#fffdf7',
    textShadowColor: '#39443c',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  blackPiece: {
    color: '#27332b',
    textShadowColor: '#eff0e9',
    textShadowOffset: { width: 0, height: 0.5 },
    textShadowRadius: 1,
  },
});
