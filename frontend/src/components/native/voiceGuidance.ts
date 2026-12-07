import * as Speech from 'expo-speech';
import type { LanguageCode } from '../types/models';

export async function speakNavigationGuidance(
  text: string,
  language: LanguageCode,
  muted = false
): Promise<void> {
  if (muted || !text.trim()) return;
  try {
    await Speech.stop();
  } catch {
    // Ignore stop errors if nothing is speaking
  }

  try {
    Speech.speak(text.trim(), {
      language: language === 'en' ? 'en-US' : 'es-PE',
      rate: 0.96,
      pitch: 1.0,
      volume: 1.0,
    });
  } catch {
    // Ignore speech synthesis errors on unsupported environments
  }
}

export async function stopVoiceGuidance(): Promise<void> {
  try {
    await Speech.stop();
  } catch {
    // Ignore stop errors
  }
}
