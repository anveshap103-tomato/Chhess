import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const modeLabels = {
  local: 'Me vs Me',
  computer: 'Me vs Computer',
};

export default function GameScreen({ navigation, route }) {
  const mode = route.params?.mode ?? 'local';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>SELECTED MODE</Text>
        <Text style={styles.title}>{modeLabels[mode] ?? 'Me vs Me'}</Text>
        <View style={styles.placeholder}>
          <Text style={styles.placeholderPiece}>♞</Text>
          <Text style={styles.placeholderText}>Chess game will appear here.</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <Text style={styles.backButtonText}>Back to home</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f5f4ef' },
  content: { flex: 1, padding: 24 },
  eyebrow: { color: '#718076', fontSize: 9, letterSpacing: 1.8, fontWeight: '800', marginTop: 8 },
  title: { color: '#1d2922', fontSize: 27, fontWeight: '700', marginTop: 7 },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e4dd', borderRadius: 22, marginVertical: 24, padding: 24 },
  placeholderPiece: { color: '#245a43', fontSize: 54 },
  placeholderText: { color: '#7c847e', fontSize: 14, textAlign: 'center', marginTop: 13 },
  backButton: { minHeight: 52, borderRadius: 14, backgroundColor: '#245a43', alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.82 },
  backButtonText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
