import AsyncStorage from '@react-native-async-storage/async-storage';

const DEVICE_ID_STORAGE_KEY = '@celendin_explore_device_id_v1';

let cachedDeviceId: string | null = null;
let pendingDeviceIdPromise: Promise<string> | null = null;

function generateUniqueDeviceId(): string {
  const timePart = Date.now().toString(36);
  const randA = Math.random().toString(36).slice(2, 10);
  const randB = Math.random().toString(36).slice(2, 10);
  return `tel-${timePart}-${randA}${randB}`
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);
}

export async function getOrCreateDeviceId(): Promise<string> {
  if (cachedDeviceId) return cachedDeviceId;
  if (pendingDeviceIdPromise) return pendingDeviceIdPromise;

  pendingDeviceIdPromise = (async () => {
    try {
      const existing = await AsyncStorage.getItem(DEVICE_ID_STORAGE_KEY);
      const clean = existing
        ? existing.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
        : '';
      if (clean) {
        cachedDeviceId = clean;
        return clean;
      }
    } catch {
      // Ignora error de lectura y genera un identificador nuevo
    }

    const generated = generateUniqueDeviceId();
    cachedDeviceId = generated;
    try {
      await AsyncStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
    } catch {
      // Mantiene el ID en memoria durante la sesión
    }
    return generated;
  })();

  try {
    return await pendingDeviceIdPromise;
  } finally {
    pendingDeviceIdPromise = null;
  }
}
