import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

function getResult(state) {
  if (state.isCheckmate) {
    const winner = state.turn === 'w' ? 'Black' : 'White';
    return { title: `${winner} wins`, reason: 'Checkmate' };
  }
  const reason = {
    stalemate: 'Stalemate',
    'insufficient-material': 'Insufficient material',
    'threefold-repetition': 'Threefold repetition',
    'fifty-move-rule': 'Fifty-move rule',
    draw: 'Draw',
  }[state.drawReason] ?? 'Draw';
  return { title: 'Game drawn', reason };
}

export default function GameResult({ visible, state, finalMove, onPlayAgain, onHome }) {
  if (!state) return null;
  const result = getResult(state);

  return (
    <Modal animationType="fade" onRequestClose={onHome} transparent visible={visible}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.mark}><Text style={styles.markText}>{state.isCheckmate ? '♚' : '½'}</Text></View>
          <Text style={styles.eyebrow}>GAME COMPLETE</Text>
          <Text style={styles.title}>{result.title}</Text>
          <Text style={styles.reason}>{result.reason}</Text>
          {finalMove && (
            <Text style={styles.finalMove}>Final move  <Text style={styles.finalMoveSan}>{finalMove.san}</Text></Text>
          )}
          <Pressable accessibilityRole="button" onPress={onPlayAgain} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
            <Text style={styles.primaryText}>Play again</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onHome} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
            <Text style={styles.secondaryText}>Return to home</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: 'rgba(15, 25, 19, 0.56)' },
  card: { width: '100%', maxWidth: 360, alignItems: 'center', borderRadius: 24, backgroundColor: '#f8f7f2', padding: 23 },
  mark: { width: 52, height: 52, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#e4ece5' },
  markText: { color: '#245a43', fontSize: 31, fontWeight: '700' },
  eyebrow: { color: '#718076', fontSize: 8, fontWeight: '800', letterSpacing: 1.7, marginTop: 17 },
  title: { color: '#1d2922', fontSize: 25, fontWeight: '700', marginTop: 6 },
  reason: { color: '#7c847e', fontSize: 13, marginTop: 4 },
  finalMove: { color: '#89928a', fontSize: 10, marginTop: 15 },
  finalMoveSan: { color: '#245a43', fontWeight: '800' },
  primaryButton: { width: '100%', minHeight: 49, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#245a43', marginTop: 21 },
  primaryText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  secondaryButton: { width: '100%', minHeight: 45, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#e4ece5', marginTop: 8 },
  secondaryText: { color: '#245a43', fontSize: 12, fontWeight: '700' },
  pressed: { opacity: 0.78 },
});
