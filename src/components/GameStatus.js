import { StyleSheet, Text, View } from 'react-native';

function statusLabel(state) {
  if (state.isCheckmate) return `Checkmate — ${state.turn === 'w' ? 'Black' : 'White'} wins`;
  if (state.isStalemate) return 'Draw — stalemate';
  if (state.isDraw) {
    const reason = state.drawReason?.replaceAll('-', ' ') ?? 'draw';
    return `Draw — ${reason}`;
  }
  const player = state.turn === 'w' ? 'White' : 'Black';
  return state.isCheck ? `${player} is in check` : `${player}'s turn`;
}

export default function GameStatus({ state, mode, difficulty, lastMove }) {
  const playerLabel = state.turn === 'w' ? 'White to move' : 'Black to move';
  return (
    <View style={styles.panel}>
      <View style={styles.topRow}>
        <View style={[styles.indicator, state.isGameOver && styles.gameOverIndicator, state.isCheck && styles.checkIndicator]} />
        <Text accessibilityLiveRegion="polite" style={styles.status}>{statusLabel(state)}</Text>
      </View>
      <View style={styles.bottomRow}>
        <Text style={styles.mode}>{mode === 'computer' ? `VS COMPUTER · ${difficulty?.toUpperCase() ?? 'MEDIUM'}` : 'PASS & PLAY'}</Text>
        <Text style={styles.turn}>{state.isGameOver ? 'GAME OVER' : playerLabel.toUpperCase()}</Text>
      </View>
      {lastMove && <Text style={styles.lastMove}>Last move  <Text style={styles.lastMoveSan}>{lastMove.san}</Text></Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { width: '100%', maxWidth: 520, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#e5e4dd', padding: 14 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  indicator: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#74a57b' },
  checkIndicator: { backgroundColor: '#d77a6c' },
  gameOverIndicator: { backgroundColor: '#9aa19a' },
  status: { color: '#27332b', fontSize: 14, fontWeight: '700' },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 8 },
  mode: { flexShrink: 1, color: '#7d887f', fontSize: 8, letterSpacing: 0.7, fontWeight: '800' },
  turn: { color: '#7d887f', fontSize: 8, letterSpacing: 0.7, fontWeight: '800' },
  lastMove: { color: '#89928a', fontSize: 10, marginTop: 9 },
  lastMoveSan: { color: '#245a43', fontWeight: '800' },
});
