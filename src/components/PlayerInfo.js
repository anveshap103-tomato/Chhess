import { StyleSheet, Text, View } from 'react-native';

export default function PlayerInfo({ name, color, active }) {
  const isWhite = color === 'w';
  return (
    <View style={[styles.container, active && styles.activeContainer]}>
      <View style={[styles.pieceBadge, isWhite ? styles.whiteBadge : styles.blackBadge]}>
        <Text style={[styles.piece, isWhite ? styles.whitePiece : styles.blackPiece]}>{isWhite ? '♙' : '♟'}</Text>
      </View>
      <View style={styles.copy}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.color}>{isWhite ? 'White pieces' : 'Black pieces'}</Text>
      </View>
      <View style={[styles.turnBadge, active && styles.activeTurnBadge]}>
        <Text style={[styles.turnText, active && styles.activeTurnText]}>{active ? 'TO MOVE' : color === 'w' ? 'WHITE' : 'BLACK'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: 520, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 14, borderWidth: 1, borderColor: '#e5e4dd', backgroundColor: '#fff' },
  activeContainer: { borderColor: '#aac4ae', backgroundColor: '#f7faf6' },
  pieceBadge: { width: 35, height: 35, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  whiteBadge: { backgroundColor: '#eee9dc' },
  blackBadge: { backgroundColor: '#e2e9e1' },
  piece: { fontSize: 23, lineHeight: 27 },
  whitePiece: { color: '#fffdf7', textShadowColor: '#39443c', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  blackPiece: { color: '#27332b' },
  copy: { flex: 1 },
  name: { color: '#29342d', fontSize: 12, fontWeight: '700' },
  color: { color: '#89928a', fontSize: 9, marginTop: 2 },
  turnBadge: { borderRadius: 8, backgroundColor: '#eeede7', paddingHorizontal: 8, paddingVertical: 5 },
  activeTurnBadge: { backgroundColor: '#245a43' },
  turnText: { color: '#7c847e', fontSize: 8, fontWeight: '800', letterSpacing: 0.6 },
  activeTurnText: { color: '#fff' },
});
