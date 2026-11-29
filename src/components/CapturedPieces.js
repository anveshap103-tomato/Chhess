import { StyleSheet, Text, View } from 'react-native';

const glyphs = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };

export default function CapturedPieces({ pieces, color }) {
  const title = color === 'w' ? 'White pieces captured' : 'Black pieces captured';
  const pieceColor = color === 'w' ? 'white' : 'black';
  return (
    <View accessibilityLabel={title} style={styles.container}>
      <Text style={styles.label}>{title}</Text>
      <View style={styles.pieces}>
        {pieces.length ? pieces.map((piece, index) => (
          <Text key={`${piece.type}-${index}`} style={[styles.piece, pieceColor === 'white' ? styles.whitePiece : styles.blackPiece]}>
            {glyphs[piece.type]}
          </Text>
        )) : <Text style={styles.empty}>—</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: 520, minHeight: 27, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 5 },
  label: { width: 112, color: '#929990', fontSize: 8, fontWeight: '700' },
  pieces: { flex: 1, minHeight: 23, flexDirection: 'row', alignItems: 'center' },
  piece: { fontSize: 17, lineHeight: 21, marginRight: 1 },
  whitePiece: { color: '#fffdf7', textShadowColor: '#39443c', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  blackPiece: { color: '#27332b' },
  empty: { color: '#c5c8c2', fontSize: 12 },
});
