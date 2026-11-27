import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const colors = {
  background: '#f5f4ef',
  ink: '#1d2922',
  muted: '#7c847e',
  green: '#245a43',
  paleGreen: '#e4ece5',
  line: '#e5e4dd',
  white: '#ffffff',
};

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.brandMark}>
              <Text style={styles.brandMarkText}>♞</Text>
            </View>
            <Text style={styles.brandName}>CHESS</Text>
          </View>
          <Link href="/sign-in" asChild>
            <Pressable accessibilityRole="button" style={styles.profileButton}>
              <Text style={styles.profileInitial}>G</Text>
            </Pressable>
          </Link>
        </View>

        <View style={styles.welcome}>
          <Text style={styles.eyebrow}>YOUR NEXT MOVE</Text>
          <Text style={styles.title}>A little strategy{ '\n' }goes a long way.</Text>
          <Text style={styles.subtitle}>Find a game, settle in, and enjoy the board.</Text>
        </View>

        <View style={styles.playCard}>
          <View style={styles.cardTopline}>
            <View style={styles.liveDot} />
            <Text style={styles.cardEyebrow}>READY WHEN YOU ARE</Text>
          </View>
          <Text style={styles.cardTitle}>Make time for a game.</Text>
          <Text style={styles.cardBody}>
            Sign in to find your games and play with friends. Your account will connect when the
            Chess service is configured.
          </Text>
          <Link href="/sign-in" asChild>
            <Pressable accessibilityRole="button" style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
              <Text style={styles.primaryButtonText}>Sign in to play</Text>
              <Text style={styles.buttonArrow}>→</Text>
            </Pressable>
          </Link>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your games</Text>
          <Text style={styles.sectionCount}>0</Text>
        </View>
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <Text style={styles.emptyPiece}>♙</Text>
          </View>
          <Text style={styles.emptyTitle}>The board is yours.</Text>
          <Text style={styles.emptyBody}>
            Sign in to see your active games and pick up where you left off.
          </Text>
        </View>

        <Link href="/game/preview" asChild>
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.previewButton, pressed && styles.pressed]}>
            <Text style={styles.previewButtonText}>Explore the board</Text>
            <Text style={styles.previewArrow}>↗</Text>
          </Pressable>
        </Link>

        <View style={styles.footer}>
          <View style={styles.footerLine} />
          <Text style={styles.footerText}>THINK AHEAD. PLAY YOUR WAY.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: colors.white, fontSize: 25, lineHeight: 29 },
  brandName: { color: colors.ink, fontSize: 13, fontWeight: '800', letterSpacing: 2.4 },
  profileButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.paleGreen, alignItems: 'center', justifyContent: 'center' },
  profileInitial: { color: colors.green, fontSize: 15, fontWeight: '700' },
  welcome: { marginTop: 40, marginBottom: 25 },
  eyebrow: { color: colors.green, fontSize: 10, letterSpacing: 2.2, fontWeight: '800', marginBottom: 13 },
  title: { color: colors.ink, fontSize: 35, lineHeight: 41, fontWeight: '700', letterSpacing: -1.1 },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 12 },
  playCard: { backgroundColor: colors.green, borderRadius: 24, padding: 22, overflow: 'hidden' },
  cardTopline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#b5d1a9' },
  cardEyebrow: { color: '#c5d7ca', fontSize: 9, letterSpacing: 1.7, fontWeight: '800' },
  cardTitle: { color: colors.white, fontSize: 24, lineHeight: 29, fontWeight: '700', letterSpacing: -0.5, marginTop: 17 },
  cardBody: { color: '#d4e1d7', fontSize: 13, lineHeight: 20, marginTop: 8, marginBottom: 19 },
  primaryButton: { backgroundColor: '#f3f0e6', borderRadius: 14, paddingHorizontal: 16, minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pressed: { opacity: 0.82 },
  primaryButtonText: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  buttonArrow: { color: colors.green, fontSize: 20, fontWeight: '600' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 30, marginBottom: 13, gap: 9 },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '700', letterSpacing: -0.3 },
  sectionCount: { color: colors.muted, fontSize: 11, fontWeight: '600', backgroundColor: '#e9e8e1', overflow: 'hidden', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 3 },
  emptyCard: { alignItems: 'center', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 20, paddingHorizontal: 25, paddingVertical: 25 },
  emptyIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.paleGreen, alignItems: 'center', justifyContent: 'center' },
  emptyPiece: { color: colors.green, fontSize: 27 },
  emptyTitle: { color: colors.ink, fontSize: 15, fontWeight: '700', marginTop: 14 },
  emptyBody: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 6 },
  previewButton: { minHeight: 48, marginTop: 13, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: '#eeede7', paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  previewButtonText: { color: colors.green, fontSize: 13, fontWeight: '700' },
  previewArrow: { color: colors.green, fontSize: 17, fontWeight: '600' },
  footer: { alignItems: 'center', marginTop: 31 },
  footerLine: { height: 1, width: 36, backgroundColor: '#cacdc5', marginBottom: 12 },
  footerText: { color: '#9a9e98', fontSize: 8, letterSpacing: 2, fontWeight: '700' },
});
