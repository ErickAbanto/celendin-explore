import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

export type PickImageResult =
  | { cancelled: true }
  | { cancelled?: false; error: string }
  | { cancelled: false; dataUrl: string; fileName: string };

export async function pickCompressedImageFromDevice(): Promise<PickImageResult> {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    return new Promise<PickImageResult>((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e: Event) => {
        const target = e.target as HTMLInputElement | null;
        const file = target?.files?.[0];
        if (!file) {
          resolve({ cancelled: true });
          return;
        }
        const reader = new FileReader();
        reader.onload = (ev: ProgressEvent<FileReader>) => {
          const resultStr =
            typeof ev.target?.result === 'string' ? ev.target.result : '';
          const img = new window.Image();
          img.onload = () => {
            const MAX_W = 680;
            const MAX_H = 440;
            let w = img.width || MAX_W;
            let h = img.height || MAX_H;
            if (w > MAX_W) {
              h = Math.round(h * (MAX_W / w));
              w = MAX_W;
            }
            if (h > MAX_H) {
              w = Math.round(w * (MAX_H / h));
              h = MAX_H;
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, w, h);
              const dataUrl = canvas.toDataURL('image/jpeg', 0.45);
              resolve({
                cancelled: false,
                dataUrl,
                fileName: file.name || 'imagen-subida.jpg',
              });
              return;
            }
            resolve({
              cancelled: false,
              dataUrl: resultStr,
              fileName: file.name || 'imagen-subida.jpg',
            });
          };
          img.onerror = () => {
            resolve({
              cancelled: false,
              dataUrl: resultStr,
              fileName: file.name || 'imagen-subida.jpg',
            });
          };
          img.src = resultStr;
        };
        reader.readAsDataURL(file);
      };
      input.click();
    });
  }

  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (perm && perm.granted === false) {
    return {
      error: 'Permite el acceso a tus fotos/galería para poder subir la imagen.',
    };
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [16, 10],
    quality: 0.35,
    base64: true,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return { cancelled: true };
  }

  const asset = result.assets[0];
  let dataUrl = '';

  try {
    const manipulated = await ImageManipulator.manipulateAsync(
      asset.uri,
      [{ resize: { width: 680 } }],
      {
        compress: 0.42,
        format: ImageManipulator.SaveFormat.JPEG,
        base64: true,
      }
    );
    if (manipulated?.base64) {
      dataUrl = `data:image/jpeg;base64,${manipulated.base64}`;
    }
  } catch {
    // Fallback a base64 de ImagePicker
  }

  if (!dataUrl) {
    const mime = asset.mimeType || 'image/jpeg';
    dataUrl = asset.base64
      ? `data:${mime};base64,${asset.base64}`
      : asset.uri;
  }

  return {
    cancelled: false,
    dataUrl,
    fileName: asset.fileName || 'foto-galeria.jpg',
  };
}
