import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen({ navigation }) {
  const openGame = (mode) => navigation.navigate(mode === 'computer' ? 'GameSetup' : 'Game', { mode });

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <Image source={require('../../assets/icons/icon.png')} style={styles.appIcon} />
        <Text style={styles.title}>Offline Chess</Text>
        <Text style={styles.subtitle}>A simple chess game, ready whenever you are.</Text>

        <View style={styles.buttons}>
          <Pressable
            accessibilityRole="button"
            onPress={() => openGame('local')}
            style={({ pressed }) => [styles.button, styles.primaryButton, pressed && styles.pressed]}
          >
            <Text style={styles.primaryButtonText}>Me vs Me</Text>
            <Text style={styles.primaryArrow}>→</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => openGame('computer')}
            style={({ pressed }) => [styles.button, styles.secondaryButton, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryButtonText}>Me vs Computer</Text>
            <Text style={styles.secondaryArrow}>→</Text>
          </Pressable>
        </View>

        <Text style={styles.offlineNote}>NO ACCOUNT · NO INTERNET REQUIRED</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f5f4ef' },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: 28 },
  appIcon: { width: 64, height: 64, borderRadius: 18, marginBottom: 24 },
  title: { color: '#1d2922', fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: -0.8 },
  subtitle: { color: '#7c847e', fontSize: 14, lineHeight: 21, marginTop: 9, maxWidth: 285 },
  buttons: { gap: 12, marginTop: 32 },
  button: { minHeight: 56, borderRadius: 16, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  primaryButton: { backgroundColor: '#245a43' },
  secondaryButton: { backgroundColor: '#e4ece5', borderWidth: 1, borderColor: '#d4dfd5' },
  pressed: { opacity: 0.82 },
  primaryButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  secondaryButtonText: { color: '#245a43', fontSize: 15, fontWeight: '700' },
  primaryArrow: { color: '#fff', fontSize: 21, fontWeight: '600' },
  secondaryArrow: { color: '#245a43', fontSize: 21, fontWeight: '600' },
  offlineNote: { color: '#9a9e98', fontSize: 8, letterSpacing: 1.5, fontWeight: '700', textAlign: 'center', marginTop: 28 },
});
