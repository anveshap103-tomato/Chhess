import { useState } from 'react';
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { savePreferences } from '../services/storageService';

const colors = [
  { value: 'white', label: 'White', detail: 'Move first' },
  { value: 'black', label: 'Black', detail: 'Computer moves first' },
];

const difficulties = [
  { value: 'easy', label: 'Easy', elo: '1320 Elo*' },
  { value: 'medium', label: 'Medium', elo: '1400 Elo' },
  { value: 'hard', label: 'Hard', elo: '2000 Elo' },
];

function Choice({ selected, label, detail, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.choice, selected && styles.selectedChoice, pressed && styles.pressed]}
    >
      <Text style={[styles.choiceLabel, selected && styles.selectedText]}>{label}</Text>
      <Text style={[styles.choiceDetail, selected && styles.selectedDetail]}>{detail}</Text>
    </Pressable>
  );
}

export default function GameSetupScreen({ navigation, route }) {
  const preferredColor = route.params?.preferences?.playerColor === 'black' ? 'black' : 'white';
  const preferredDifficulty = ['easy', 'medium', 'hard'].includes(route.params?.preferences?.difficulty)
    ? route.params.preferences.difficulty
    : 'medium';
  const [playerColor, setPlayerColor] = useState(preferredColor);
  const [difficulty, setDifficulty] = useState(preferredDifficulty);

  const startGame = async () => {
    try {
      await savePreferences({ playerColor, difficulty });
    } catch {
      Alert.alert('Preferences not saved', 'The game can start, but these preferences could not be stored on this device.');
    }
    navigation.navigate('Game', { mode: 'computer', playerColor, difficulty });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <Text style={styles.eyebrow}>COMPUTER GAME</Text>
          <Text style={styles.title}>Set up your match</Text>
          <Text style={styles.subtitle}>Choose your side and how challenging the computer should be.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Play as</Text>
          <View style={styles.options}>
            {colors.map((color) => (
              <Choice
                key={color.value}
                selected={playerColor === color.value}
                label={color.label}
                detail={color.detail}
                onPress={() => setPlayerColor(color.value)}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Difficulty</Text>
          <View style={styles.options}>
            {difficulties.map((level) => (
              <Choice
                key={level.value}
                selected={difficulty === level.value}
                label={level.label}
                detail={level.elo}
                onPress={() => setDifficulty(level.value)}
              />
            ))}
          </View>
        </View>

        <Text style={styles.note}>Difficulty values configure Stockfish strength and are not guaranteed ratings. Easy uses the engine’s supported minimum.</Text>

        <Pressable
          accessibilityRole="button"
          onPress={startGame}
          style={({ pressed }) => [styles.startButton, pressed && styles.pressed]}
        >
          <Text style={styles.startText}>Start game</Text>
          <Text style={styles.startArrow}>→</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f5f4ef' },
  content: { flexGrow: 1, paddingHorizontal: 22, paddingVertical: 24, gap: 28 },
  heading: { gap: 7 },
  eyebrow: { color: '#718076', fontSize: 9, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: '#1d2922', fontSize: 27, fontWeight: '700' },
  subtitle: { maxWidth: 340, color: '#7c847e', fontSize: 13, lineHeight: 19 },
  section: { gap: 11 },
  sectionTitle: { color: '#27332b', fontSize: 14, fontWeight: '700' },
  options: { flexDirection: 'row', gap: 9 },
  choice: { flex: 1, minHeight: 75, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e4dd' },
  selectedChoice: { backgroundColor: '#e4ece5', borderColor: '#245a43' },
  choiceLabel: { color: '#27332b', fontSize: 13, fontWeight: '700' },
  choiceDetail: { color: '#89928a', fontSize: 10, marginTop: 5 },
  selectedText: { color: '#245a43' },
  selectedDetail: { color: '#557361' },
  startButton: { minHeight: 54, marginTop: 'auto', borderRadius: 15, paddingHorizontal: 18, backgroundColor: '#245a43', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  startText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  startArrow: { color: '#fff', fontSize: 20, fontWeight: '600' },
  note: { color: '#89928a', fontSize: 10, lineHeight: 15 },
  pressed: { opacity: 0.78 },
});
