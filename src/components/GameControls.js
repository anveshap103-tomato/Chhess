import { Pressable, StyleSheet, Text, View } from 'react-native';

function ControlButton({ label, onPress, disabled, primary = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.primaryButton : styles.secondaryButton,
        disabled && styles.disabledButton,
        pressed && styles.pressed,
      ]}
    >
      <Text style={primary ? styles.primaryText : styles.secondaryText}>{label}</Text>
    </Pressable>
  );
}

export default function GameControls({ canUndo, onUndo, onRestart, onBack }) {
  return (
    <View style={styles.container}>
      <ControlButton label="Undo move" onPress={onUndo} disabled={!canUndo} />
      <ControlButton label="Restart" onPress={onRestart} primary />
      <ControlButton label="Home" onPress={onBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: 520, flexDirection: 'row', gap: 9 },
  button: { minHeight: 45, flex: 1, borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  primaryButton: { backgroundColor: '#245a43' },
  secondaryButton: { backgroundColor: '#e4ece5' },
  disabledButton: { opacity: 0.45 },
  pressed: { opacity: 0.78 },
  primaryText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  secondaryText: { color: '#245a43', fontSize: 11, fontWeight: '700' },
});
