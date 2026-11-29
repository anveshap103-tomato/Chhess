import { useCallback, useEffect, useRef, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { Alert, AppState, Image, Linking, Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import { persistAvatar, removePersistedAvatar } from '../services/avatarService';
import { loadAppData, savePreferences } from '../services/storageService';
import { localNotifications } from '../services/notificationService';

function permissionText(permission) {
  if (!permission || permission.status === 'undetermined') return 'Not requested';
  return permission.granted ? 'Allowed' : (permission.canAskAgain ? 'Not allowed' : 'Blocked in Android settings');
}

export default function SettingsScreen() {
  const focused = useIsFocused();
  const [preferences, setPreferences] = useState(null);
  const [cameraPermission, setCameraPermission] = useState(null);
  const [notificationPermission, setNotificationPermission] = useState(null);
  const [previewUri, setPreviewUri] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [data, camera, notification, pendingPickerResult] = await Promise.all([
        loadAppData(),
        ImagePicker.getCameraPermissionsAsync(),
        Notifications.getPermissionsAsync(),
        ImagePicker.getPendingResultAsync(),
      ]);
      if (!mountedRef.current) return;
      setPreferences(data.preferences);
      setCameraPermission(camera);
      setNotificationPermission(notification);
      if (pendingPickerResult && !pendingPickerResult.canceled && pendingPickerResult.assets?.[0]?.uri) {
        setPreviewUri(pendingPickerResult.assets[0].uri);
      }
      setError('');
    } catch (loadError) {
      if (mountedRef.current) setError(loadError.message || 'Settings could not be loaded.');
    }
  }, []);

  useEffect(() => {
    if (!focused) return undefined;
    const timer = setTimeout(refresh, 0);
    return () => clearTimeout(timer);
  }, [focused, refresh]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && focused) refresh();
    });
    return () => subscription.remove();
  }, [focused, refresh]);

  const showPermissionBlocked = useCallback((name) => {
    Alert.alert(
      `${name} permission is off`,
      `Allow ${name.toLowerCase()} access in Android settings to use this feature.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open settings', onPress: () => Linking.openSettings().catch(() => setError('Android settings could not be opened.')) },
      ],
    );
  }, []);

  const openCamera = async () => {
    try {
      let permission = await ImagePicker.getCameraPermissionsAsync();
      if (!permission.granted) {
        if (!permission.canAskAgain) {
          setCameraPermission(permission);
          showPermissionBlocked('Camera');
          return;
        }
        const approved = await new Promise((resolve) => Alert.alert(
          'Use your camera',
          'Offline Chess uses the camera only to take a profile picture.',
          [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: 'Continue', onPress: () => resolve(true) }],
          { cancelable: true, onDismiss: () => resolve(false) },
        ));
        if (!approved) return;
        permission = await ImagePicker.requestCameraPermissionsAsync();
      }
      setCameraPermission(permission);
      if (!permission.granted) {
        if (!permission.canAskAgain) showPermissionBlocked('Camera');
        else Alert.alert('Camera permission denied', 'Camera access is needed to take a profile picture. You can choose one from the gallery instead.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.85 });
      if (!result.canceled && result.assets?.[0]?.uri) setPreviewUri(result.assets[0].uri);
    } catch (captureError) {
      Alert.alert('Camera unavailable', captureError.message || 'The camera could not take a picture.');
    }
  };

  const openGallery = async () => {
    try {
      // Android's system Photo Picker grants access only to the chosen image.
      // It does not require broad photo-library permission.
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.85 });
      if (!result.canceled && result.assets?.[0]?.uri) setPreviewUri(result.assets[0].uri);
    } catch (pickerError) {
      Alert.alert('Gallery unavailable', pickerError.message || 'The image picker could not be opened.');
    }
  };

  const chooseAvatarSource = () => Alert.alert('Profile picture', 'Choose where to get your picture.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Choose from gallery', onPress: openGallery },
    { text: 'Take a photo', onPress: openCamera },
  ]);

  const confirmAvatar = async () => {
    if (!previewUri || busy) return;
    setBusy(true);
    try {
      const savedUri = await persistAvatar(previewUri);
      await savePreferences({ avatarUri: savedUri });
      if (!mountedRef.current) return;
      const previousUri = preferences?.avatarUri;
      setPreferences((current) => ({ ...current, avatarUri: savedUri }));
      setPreviewUri(null);
      if (previousUri && previousUri !== savedUri) removePersistedAvatar(previousUri);
    } catch (saveError) {
      if (mountedRef.current) setError(saveError.message || 'The profile picture could not be saved.');
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  const removeAvatar = () => Alert.alert('Remove profile picture?', 'Your default avatar will be shown instead.', [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Remove', style: 'destructive', onPress: async () => {
        try {
          const oldUri = preferences?.avatarUri;
          await savePreferences({ avatarUri: null });
          if (!mountedRef.current) return;
          setPreferences((current) => ({ ...current, avatarUri: null }));
          removePersistedAvatar(oldUri);
        } catch (removeError) {
          if (mountedRef.current) setError(removeError.message || 'The profile picture could not be removed.');
        }
      },
    },
  ]);

  const enableNotifications = async () => {
    try {
      const permission = await localNotifications.requestPermission();
      if (!mountedRef.current) return;
      setNotificationPermission(permission);
      if (!permission.granted) {
        if (!permission.canAskAgain) showPermissionBlocked('Notifications');
        else Alert.alert('Notifications not allowed', 'Android will not show game reminders until notification permission is allowed.');
        return;
      }
      await savePreferences({ notificationsEnabled: true });
      if (!mountedRef.current) return;
      setPreferences((current) => ({ ...current, notificationsEnabled: true }));
      await localNotifications.scheduleReminderForSavedGame();
    } catch (notificationError) {
      if (mountedRef.current) setError(notificationError.message || 'Notifications could not be enabled.');
    }
  };

  const disableNotifications = async () => {
    try {
      await savePreferences({ notificationsEnabled: false });
      if (!mountedRef.current) return;
      setPreferences((current) => ({ ...current, notificationsEnabled: false }));
      await localNotifications.cancelReminder();
    } catch (notificationError) {
      if (mountedRef.current) setError(notificationError.message || 'The reminder could not be cancelled.');
    }
  };

  const toggleNotifications = () => {
    if (preferences?.notificationsEnabled && notificationPermission?.granted) {
      disableNotifications();
      return;
    }
    Alert.alert(
      'Allow game reminders?',
      'Offline Chess can remind you once after a day if you leave an unfinished game. Reminders stay on this device.',
      [{ text: 'Not now', style: 'cancel' }, { text: 'Continue', onPress: enableNotifications }],
    );
  };

  if (!preferences) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}><Text style={styles.muted}>{error || 'Loading settings...'}</Text></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>ON THIS DEVICE</Text>
        <Text style={styles.title}>Settings</Text>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Player picture</Text>
          <View style={styles.avatarRow}>
            {preferences.avatarUri
              ? <Image source={{ uri: preferences.avatarUri }} onError={() => setError('The saved profile picture is unavailable. Choose a new one or remove it.')} style={styles.avatar} />
              : <View style={[styles.avatar, styles.defaultAvatar]}><Text style={styles.avatarGlyph}>♙</Text></View>}
            <View style={styles.avatarCopy}>
              <Text style={styles.label}>{preferences.avatarUri ? 'Profile picture saved' : 'Default avatar'}</Text>
              <Text style={styles.detail}>Stored privately on this device.</Text>
            </View>
          </View>
          <Pressable accessibilityRole="button" onPress={chooseAvatarSource} style={styles.actionButton}>
            <Text style={styles.actionText}>{preferences.avatarUri ? 'Replace picture' : 'Choose a picture'}</Text>
          </Pressable>
          {preferences.avatarUri ? <Pressable accessibilityRole="button" onPress={removeAvatar} style={styles.textButton}><Text style={styles.textButtonLabel}>Remove picture</Text></Pressable> : null}
          <Text style={styles.detail}>Gallery selection uses Android&apos;s Photo Picker and does not request access to all photos.</Text>
          <Text style={styles.permission}>Camera permission: {permissionText(cameraPermission)}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Game reminders</Text>
          <Text style={styles.detail}>Get one local reminder after a day if an unfinished game is still saved.</Text>
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: preferences.notificationsEnabled }} onPress={toggleNotifications} style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.label}>Unfinished-game reminder</Text>
              <Text style={styles.permission}>Notifications: {permissionText(notificationPermission)}</Text>
            </View>
            <View style={[styles.switchTrack, preferences.notificationsEnabled && styles.switchOn]}><View style={[styles.switchKnob, preferences.notificationsEnabled && styles.knobOn]} /></View>
          </Pressable>
        </View>
        <Text style={styles.footer}>Chess and profile data remain on this device.</Text>
      </ScrollView>

      <Modal animationType="fade" onRequestClose={() => setPreviewUri(null)} transparent visible={Boolean(previewUri)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.previewCard}>
            <Text style={styles.sectionTitle}>Preview profile picture</Text>
            {previewUri ? <Image source={{ uri: previewUri }} onError={() => { setPreviewUri(null); setError('That image could not be previewed. Please choose another one.'); }} style={styles.previewImage} /> : null}
            <Pressable accessibilityRole="button" disabled={busy} onPress={confirmAvatar} style={[styles.actionButton, busy && styles.disabled]}>
              <Text style={styles.actionText}>{busy ? 'Saving...' : 'Use this picture'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => setPreviewUri(null)} style={styles.textButton}><Text style={styles.textButtonLabel}>Cancel</Text></Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f5f4ef' },
  content: { padding: 20, gap: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  eyebrow: { color: '#718076', fontSize: 8, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: '#1d2922', fontSize: 26, fontWeight: '700' },
  card: { padding: 16, borderRadius: 17, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e4dd', gap: 11 },
  sectionTitle: { color: '#27332b', fontSize: 15, fontWeight: '700' },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#e7ece5' },
  defaultAvatar: { alignItems: 'center', justifyContent: 'center' },
  avatarGlyph: { color: '#245a43', fontSize: 31 },
  avatarCopy: { flex: 1, gap: 4 },
  label: { color: '#364239', fontSize: 12, fontWeight: '700' },
  detail: { color: '#7c847e', fontSize: 10, lineHeight: 15 },
  permission: { color: '#89928a', fontSize: 9, lineHeight: 14 },
  actionButton: { minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#245a43' },
  actionText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  textButton: { minHeight: 32, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: 4 },
  textButtonLabel: { color: '#7b4d47', fontSize: 10, fontWeight: '700' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 50, gap: 12 },
  toggleCopy: { flex: 1, gap: 3 },
  switchTrack: { width: 42, height: 24, borderRadius: 12, padding: 3, backgroundColor: '#d9ded9', justifyContent: 'center' },
  switchOn: { backgroundColor: '#8eaf98' },
  switchKnob: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#fff' },
  knobOn: { alignSelf: 'flex-end' },
  footer: { color: '#89928a', fontSize: 9, textAlign: 'center', marginTop: 4 },
  error: { color: '#9d4038', fontSize: 11, lineHeight: 16 },
  muted: { color: '#7c847e', fontSize: 12 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 25, 19, 0.55)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  previewCard: { width: '100%', maxWidth: 360, alignItems: 'stretch', gap: 12, padding: 19, borderRadius: 20, backgroundColor: '#f8f7f2' },
  previewImage: { width: 220, height: 220, borderRadius: 110, alignSelf: 'center', backgroundColor: '#e7ece5' },
  disabled: { opacity: 0.55 },
});
