import { useCallback, useEffect, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { restoreChessGame } from '../services/chessService';
import { clearActiveGame, discardUnreadableData, loadAppData } from '../services/storageService';

export default function HomeScreen({ navigation }) {
  const isFocused = useIsFocused();
  const [appData, setAppData] = useState(null);
  const [storageError, setStorageError] = useState(null);
  const [resumeError, setResumeError] = useState('');
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await loadAppData();
      setAppData(data);
      setStorageError(null);
      setResumeError('');
      if (data.activeGame) {
        try {
          if (!['local', 'computer'].includes(data.activeGame.mode)) throw new Error('The saved game mode is missing.');
          if (data.activeGame.mode === 'computer') {
            if (!['white', 'black'].includes(data.activeGame.playerColor)) throw new Error('The saved player color is invalid.');
            if (!['easy', 'medium', 'hard'].includes(data.activeGame.difficulty)) throw new Error('The saved computer difficulty is invalid.');
          }
          restoreChessGame(data.activeGame.moves, data.activeGame.fen, data.activeGame.turn);
        } catch (error) {
          setResumeError(error.message || 'This saved game could not be restored.');
        }
      }
    } catch (error) {
      setStorageError(error);
      setAppData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isFocused) return undefined;
    const refreshOnFocus = setTimeout(refresh, 0);
    return () => clearTimeout(refreshOnFocus);
  }, [isFocused, refresh]);

  const openGame = (mode, preferences = appData?.preferences) => {
    const route = mode === 'computer' ? 'GameSetup' : 'Game';
    navigation.navigate(route, { mode, preferences });
  };

  const startNewGame = (mode) => {
    const activeGame = appData?.activeGame;
    if (!activeGame) {
      openGame(mode);
      return;
    }

    Alert.alert(
      'Discard the saved game?',
      'Starting a new game will replace the unfinished game saved on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Discard and start',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearActiveGame(activeGame.id);
              setAppData((current) => ({ ...current, activeGame: null }));
              setResumeError('');
              openGame(mode);
            } catch {
              Alert.alert('Could not clear saved game', 'The saved game was kept. Try again or resume it.');
            }
          },
        },
      ],
    );
  };

  const resumeGame = () => {
    const savedGame = appData?.activeGame;
    if (!savedGame || resumeError) return;
    navigation.navigate('Game', {
      mode: savedGame.mode,
      playerColor: savedGame.playerColor,
      difficulty: savedGame.difficulty,
      savedGame,
    });
  };

  const confirmDiscardUnreadableData = () => Alert.alert(
    'Discard unreadable local data?',
    'This removes the corrupted saved game data, preferences, and game history from this device.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Discard data',
        style: 'destructive',
        onPress: async () => {
          try {
            await discardUnreadableData();
            await refresh();
          } catch {
            Alert.alert('Could not reset local data', 'The saved data was left unchanged.');
          }
        },
      },
    ],
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Image source={require('../../assets/icons/icon.png')} style={styles.appIcon} />
        <Text style={styles.title}>Offline Chess</Text>
        <Text style={styles.subtitle}>A simple chess game, ready whenever you are.</Text>

        {loading ? <Text style={styles.message}>Checking saved games...</Text> : null}
        {storageError ? (
          <View style={styles.warningCard}>
            <Text accessibilityRole="alert" style={styles.warningText}>{storageError.message || 'Local game data could not be read.'}</Text>
            {storageError.code === 'INVALID_SAVED_DATA' ? (
              <Pressable accessibilityRole="button" onPress={confirmDiscardUnreadableData} style={styles.warningAction}>
                <Text style={styles.warningActionText}>Discard unreadable data</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {!loading && appData?.activeGame ? (
          <View style={styles.savedCard}>
            <View style={styles.savedCopy}>
              <Text style={styles.savedEyebrow}>UNFINISHED GAME</Text>
              <Text style={styles.savedTitle}>{appData.activeGame.mode === 'computer' ? 'Me vs Computer' : 'Me vs Me'}</Text>
              <Text style={styles.savedDetail}>
                {resumeError || `${appData.activeGame.moves?.length ?? 0} moves · ${appData.activeGame.turn === 'w' ? 'White' : 'Black'} to move`}
              </Text>
            </View>
            {!resumeError ? (
              <Pressable accessibilityRole="button" onPress={resumeGame} style={styles.resumeButton}>
                <Text style={styles.resumeText}>Resume</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <View style={styles.buttons}>
          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={() => startNewGame('local')}
            style={({ pressed }) => [styles.button, styles.primaryButton, loading && styles.disabled, pressed && styles.pressed]}
          >
            <Text style={styles.primaryButtonText}>Me vs Me</Text>
            <Text style={styles.primaryArrow}>→</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={() => startNewGame('computer')}
            style={({ pressed }) => [styles.button, styles.secondaryButton, loading && styles.disabled, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryButtonText}>Me vs Computer</Text>
            <Text style={styles.secondaryArrow}>→</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => navigation.navigate('GameHistory')} style={styles.historyButton}>
            <Text style={styles.historyText}>Game History</Text>
            <Text style={styles.historyCount}>{appData?.completedGames.length ?? 0}</Text>
          </Pressable>
        </View>

        <Text style={styles.offlineNote}>NO ACCOUNT · NO INTERNET REQUIRED</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f5f4ef' },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 28, paddingVertical: 18 },
  appIcon: { width: 58, height: 58, borderRadius: 17, marginBottom: 17 },
  title: { color: '#1d2922', fontSize: 32, lineHeight: 39, fontWeight: '700', letterSpacing: -0.8 },
  subtitle: { color: '#7c847e', fontSize: 13, lineHeight: 20, marginTop: 7, maxWidth: 285 },
  message: { color: '#7c847e', fontSize: 11, marginTop: 16 },
  buttons: { gap: 10, marginTop: 23 },
  button: { minHeight: 54, borderRadius: 15, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  primaryButton: { backgroundColor: '#245a43' },
  secondaryButton: { backgroundColor: '#e4ece5', borderWidth: 1, borderColor: '#d4dfd5' },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.82 },
  primaryButtonText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  secondaryButtonText: { color: '#245a43', fontSize: 14, fontWeight: '700' },
  primaryArrow: { color: '#fff', fontSize: 20, fontWeight: '600' },
  secondaryArrow: { color: '#245a43', fontSize: 20, fontWeight: '600' },
  savedCard: { marginTop: 17, padding: 13, borderRadius: 15, backgroundColor: '#fff', borderWidth: 1, borderColor: '#dbe4dc', gap: 12 },
  savedCopy: { gap: 4 },
  savedEyebrow: { color: '#718076', fontSize: 8, fontWeight: '800', letterSpacing: 1.4 },
  savedTitle: { color: '#27332b', fontSize: 14, fontWeight: '700' },
  savedDetail: { color: '#7c847e', fontSize: 10, lineHeight: 15 },
  resumeButton: { alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#e4ece5' },
  resumeText: { color: '#245a43', fontSize: 11, fontWeight: '800' },
  warningCard: { marginTop: 15, padding: 12, borderRadius: 12, backgroundColor: '#f8e9e6', gap: 7 },
  warningText: { color: '#9d4038', fontSize: 11, lineHeight: 16 },
  warningAction: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
  warningActionText: { color: '#9d4038', fontSize: 10, fontWeight: '800' },
  historyButton: { minHeight: 43, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  historyText: { color: '#245a43', fontSize: 12, fontWeight: '700' },
  historyCount: { color: '#89928a', fontSize: 11, fontWeight: '700' },
  offlineNote: { color: '#9a9e98', fontSize: 8, letterSpacing: 1.4, fontWeight: '700', textAlign: 'center', marginTop: 20 },
});
