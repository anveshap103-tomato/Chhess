import { Directory, File, Paths } from 'expo-file-system';

const avatarDirectory = new Directory(Paths.document, 'avatars');

function imageExtension(uri) {
  const match = uri.split(/[?#]/, 1)[0].match(/\.([a-z0-9]+)$/i);
  const extension = match?.[1]?.toLowerCase();
  return ['jpg', 'jpeg', 'png', 'webp', 'heic'].includes(extension) ? extension : 'jpg';
}

export async function persistAvatar(uri) {
  if (typeof uri !== 'string' || !uri.trim()) throw new Error('The selected image is unavailable. Please choose it again.');
  const source = new File(uri);
  if (!source.exists) throw new Error('The selected image is no longer available. Please choose it again.');

  avatarDirectory.create({ idempotent: true, intermediates: true });
  const name = `avatar-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${imageExtension(uri)}`;
  const destination = new File(avatarDirectory, name);
  await source.copy(destination);
  if (!destination.exists) throw new Error('The avatar could not be saved on this device.');
  return destination.uri;
}

export function removePersistedAvatar(uri) {
  if (typeof uri !== 'string' || !uri.startsWith(avatarDirectory.uri)) return;
  const file = new File(uri);
  if (file.exists) file.delete();
}
