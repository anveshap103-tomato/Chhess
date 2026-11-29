import { useEffect, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { loadAppData } from '../services/storageService';

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
}

function formatMoves(moves = []) {
  const turns = [];
  for (let index = 0; index < moves.length; index += 2) {
    turns.push(`${Math.floor(index / 2) + 1}. ${moves[index]}${moves[index + 1] ? ` ${moves[index + 1]}` : ''}`);
  }
  return turns.join('   ');
}

export default function GameHistoryScreen() {
  const [games, setGames] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    loadAppData()
      .then((data) => {
        if (isMounted) setGames(data.completedGames);
      })
      .catch((loadError) => {
        if (isMounted) setError(loadError.message || 'Game history could not be read.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => { isMounted = false; };
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>ON THIS DEVICE</Text>
        <Text style={styles.title}>Game History</Text>
        <Text style={styles.subtitle}>Completed games are saved locally.</Text>

        {loading ? <Text style={styles.empty}>Loading game history...</Text> : null}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {!loading && !error && games.length === 0 ? <Text style={styles.empty}>No completed games yet.</Text> : null}

        {games.map((game) => {
          const expanded = expandedId === game.id;
          return (
            <View key={game.id} style={styles.card}>
              <View style={styles.cardHeading}>
                <View style={styles.resultCopy}>
                  <Text style={styles.result}>{game.resultLabel || game.result || 'Game completed'}</Text>
                  <Text style={styles.mode}>{game.mode === 'computer' ? 'ME VS COMPUTER' : 'ME VS ME'}</Text>
                </View>
                <Text style={styles.date}>{formatDate(game.completedAt)}</Text>
              </View>
              <Text style={styles.reason}>{game.endReason === 'checkmate' ? 'Checkmate' : (game.endReason || 'Game finished').replaceAll('-', ' ')}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                onPress={() => setExpandedId(expanded ? null : game.id)}
                style={styles.movesButton}
              >
                <Text style={styles.movesButtonText}>{expanded ? 'Hide moves' : 'View moves'}</Text>
              </Pressable>
              {expanded ? (
                <Text selectable style={styles.moves}>{game.sanMoves?.length ? formatMoves(game.sanMoves) : 'No moves recorded.'}</Text>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f5f4ef' },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 30, gap: 10 },
  eyebrow: { color: '#718076', fontSize: 8, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: '#1d2922', fontSize: 26, fontWeight: '700' },
  subtitle: { color: '#7c847e', fontSize: 12, lineHeight: 18, marginBottom: 5 },
  empty: { color: '#89928a', fontSize: 12, marginTop: 16 },
  error: { color: '#9d4038', fontSize: 12, marginTop: 15 },
  card: { padding: 14, borderRadius: 15, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e4dd', gap: 8 },
  cardHeading: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  resultCopy: { flex: 1, gap: 4 },
  result: { color: '#27332b', fontSize: 14, fontWeight: '700' },
  mode: { color: '#7d887f', fontSize: 8, letterSpacing: 0.8, fontWeight: '800' },
  date: { color: '#89928a', fontSize: 9, maxWidth: 130, textAlign: 'right' },
  reason: { color: '#7c847e', fontSize: 10, textTransform: 'capitalize' },
  movesButton: { alignSelf: 'flex-start', minHeight: 34, justifyContent: 'center', paddingHorizontal: 2 },
  movesButtonText: { color: '#245a43', fontSize: 10, fontWeight: '800' },
  moves: { color: '#435047', fontSize: 11, lineHeight: 20 },
});
