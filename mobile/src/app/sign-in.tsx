import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.keyboard} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.content}>
          <Link href="/" asChild>
            <Pressable accessibilityRole="button" style={styles.backButton}>
              <Text style={styles.backArrow}>←</Text>
              <Text style={styles.backLabel}>Back</Text>
            </Pressable>
          </Link>

          <View style={styles.mark}>
            <Text style={styles.markText}>♞</Text>
          </View>
          <Text style={styles.eyebrow}>WELCOME BACK</Text>
          <Text style={styles.title}>Your next game{ '\n' }is waiting.</Text>
          <Text style={styles.subtitle}>Sign in to find your games and meet at the board.</Text>

          <View style={styles.form}>
            <Text style={styles.label}>EMAIL</Text>
            <TextInput
              accessibilityLabel="Email address"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder="you@example.com"
              placeholderTextColor="#a5aaa4"
              style={styles.input}
              value={email}
              onChangeText={setEmail}
            />
            <Text style={[styles.label, styles.passwordLabel]}>PASSWORD</Text>
            <TextInput
              accessibilityLabel="Password"
              autoComplete="password"
              placeholder="Enter your password"
              placeholderTextColor="#a5aaa4"
              secureTextEntry
              style={styles.input}
              value={password}
              onChangeText={setPassword}
            />
            <View style={styles.notice}>
              <Text style={styles.noticeMark}>i</Text>
              <Text style={styles.noticeText}>
                Sign-in will be enabled when the Chess service connection is configured.
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: true }} disabled style={styles.submitButton}>
              <Text style={styles.submitText}>Continue</Text>
              <Text style={styles.submitArrow}>→</Text>
            </Pressable>
          </View>

          <Text style={styles.footnote}>Your account details stay on this device until you connect.</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f5f4ef' },
  keyboard: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 8 },
  backButton: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', minHeight: 44, paddingRight: 12 },
  backArrow: { color: '#245a43', fontSize: 21, marginRight: 8 },
  backLabel: { color: '#59645c', fontSize: 13, fontWeight: '600' },
  mark: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#245a43', alignItems: 'center', justifyContent: 'center', marginTop: 26 },
  markText: { color: '#fff', fontSize: 31, lineHeight: 35 },
  eyebrow: { color: '#245a43', fontSize: 10, letterSpacing: 2.2, fontWeight: '800', marginTop: 27, marginBottom: 12 },
  title: { color: '#1d2922', fontSize: 34, lineHeight: 40, fontWeight: '700', letterSpacing: -1 },
  subtitle: { color: '#7c847e', fontSize: 14, lineHeight: 21, marginTop: 11 },
  form: { marginTop: 29 },
  label: { color: '#526158', fontSize: 9, letterSpacing: 1.7, fontWeight: '800', marginBottom: 8 },
  input: { height: 53, borderRadius: 14, borderWidth: 1, borderColor: '#e1e3dc', backgroundColor: '#fff', paddingHorizontal: 15, color: '#1d2922', fontSize: 14 },
  passwordLabel: { marginTop: 19 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, backgroundColor: '#e9eee8', borderRadius: 12, padding: 12, marginTop: 17 },
  noticeMark: { width: 16, height: 16, overflow: 'hidden', textAlign: 'center', color: '#245a43', borderColor: '#a8b9aa', borderWidth: 1, borderRadius: 8, fontSize: 10, fontWeight: '700', lineHeight: 14 },
  noticeText: { flex: 1, color: '#5a6b60', fontSize: 11, lineHeight: 16 },
  submitButton: { minHeight: 52, borderRadius: 14, backgroundColor: '#c6d1c9', paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 17 },
  submitText: { color: '#617167', fontSize: 14, fontWeight: '700' },
  submitArrow: { color: '#617167', fontSize: 20 },
  footnote: { color: '#a0a59e', textAlign: 'center', fontSize: 10, lineHeight: 15, marginTop: 22, paddingHorizontal: 18 },
});
