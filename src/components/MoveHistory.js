import { ScrollView, StyleSheet, Text, View } from 'react-native';

export default function MoveHistory({ moves }) {
  const pairs = [];
  for (let index = 0; index < moves.length; index += 2) {
    pairs.push({
      number: Math.floor(index / 2) + 1,
      white: moves[index]?.san,
      black: moves[index + 1]?.san,
    });
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Move history</Text>
        <Text style={styles.count}>{moves.length} PLY</Text>
      </View>
      {pairs.length ? (
        <ScrollView style={styles.list} nestedScrollEnabled showsVerticalScrollIndicator>
          {pairs.map((pair) => (
            <View key={pair.number} style={styles.row}>
              <Text style={styles.number}>{pair.number}.</Text>
              <Text style={styles.whiteMove}>{pair.white}</Text>
              <Text style={styles.blackMove}>{pair.black ?? '…'}</Text>
            </View>
          ))}
        </ScrollView>
      ) : (
        <Text style={styles.empty}>Moves will appear here.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 520, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#e5e4dd', padding: 13 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  title: { color: '#27332b', fontSize: 12, fontWeight: '700' },
  count: { color: '#8d958e', fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  list: { maxHeight: 110 },
  row: { minHeight: 27, flexDirection: 'row', alignItems: 'center' },
  number: { width: 38, color: '#929990', fontSize: 11 },
  whiteMove: { flex: 1, color: '#29342d', fontSize: 12, fontWeight: '600' },
  blackMove: { flex: 1, color: '#59645c', fontSize: 12 },
  empty: { color: '#929990', fontSize: 11, paddingVertical: 5 },
});
