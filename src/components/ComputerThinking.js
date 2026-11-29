import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

export default function ComputerThinking({ initializing, thinking, error, onRetry }) {
  if (!initializing && !thinking && !error) return null;

  return (
    <View style={[styles.panel, error && styles.errorPanel]}>
      {initializing || thinking ? <ActivityIndicator color="#245a43" size="small" /> : null}
      <View style={styles.messageWrap}>
        <Text accessibilityLiveRegion="polite" style={[styles.message, error && styles.errorText]}>
          {initializing ? 'Preparing computer...' : thinking ? 'Computer is thinking...' : error}
        </Text>
        {error ? (
          <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retryButton}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { width: '100%', maxWidth: 520, minHeight: 48, paddingHorizontal: 13, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#e4ece5', borderRadius: 13 },
  errorPanel: { backgroundColor: '#f8e9e6' },
  messageWrap: { flex: 1, gap: 6 },
  message: { color: '#245a43', fontSize: 12, fontWeight: '600' },
  errorText: { color: '#9d4038' },
  retryButton: { alignSelf: 'flex-start', minHeight: 30, justifyContent: 'center', paddingHorizontal: 4 },
  retryText: { color: '#9d4038', fontSize: 12, fontWeight: '800' },
});
