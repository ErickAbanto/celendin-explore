import React, { type Dispatch, type SetStateAction } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { IMAGE_URL_REGEX } from '../../constants/adminDefaults';
import { pickCompressedImageFromDevice } from '../../native/imagePicker';
import { getPlaceImageSource } from '../../utils/images';
import type { ThemeColors } from '../../types/models';

export interface AdminImagePickerProps {
  imagen: string;
  uploadedFileName: string;
  showLinkInput: boolean;
  tempLinkText: string;
  colors: ThemeColors;
  onChangeImagen: (nextImagen: string) => void;
  onSetUploadedFileName: (name: string) => void;
  onSetShowLinkInput: Dispatch<SetStateAction<boolean>>;
  onSetTempLinkText: (text: string) => void;
  onError: (msg: string) => void;
}

export default function AdminImagePicker({
  imagen,
  uploadedFileName,
  showLinkInput,
  tempLinkText,
  colors,
  onChangeImagen,
  onSetUploadedFileName,
  onSetShowLinkInput,
  onSetTempLinkText,
  onError,
}: AdminImagePickerProps) {
  const rawImg = (imagen || '').trim();
  const isUploadedFile =
    rawImg.startsWith('data:image/') ||
    rawImg.startsWith('file://') ||
    rawImg.startsWith('content://');
  const isUrlImage = !isUploadedFile && IMAGE_URL_REGEX.test(rawImg);
  const previewSource = getPlaceImageSource(rawImg);
  const hasValidPreview = Boolean(
    rawImg && (isUploadedFile || isUrlImage) && previewSource
  );

  const handlePickFromDevice = async () => {
    onError('');
    try {
      const res = await pickCompressedImageFromDevice();
      if ('error' in res && res.error) {
        onError(res.error);
        return;
      }
      if (res.cancelled) return;
      if ('dataUrl' in res) {
        onSetUploadedFileName(res.fileName);
        onSetShowLinkInput(false);
        onSetTempLinkText('');
        onChangeImagen(res.dataUrl);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'intenta de nuevo';
      onError(`No se pudo abrir la galería: ${msg}`);
    }
  };

  const handleApplyImageLink = () => {
    const cleanUrl = tempLinkText.trim();
    if (!cleanUrl) {
      onError('Pega un link de imagen antes de aplicar.');
      return;
    }
    if (!IMAGE_URL_REGEX.test(cleanUrl)) {
      onError('El link de la imagen debe empezar con http:// o https://');
      return;
    }
    onError('');
    onSetUploadedFileName('');
    onChangeImagen(cleanUrl);
  };

  return (
    <View style={styles.uploadSectionWrap}>
      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Imagen de referencia / portada (Se guarda en MongoDB Atlas)
      </Text>

      <TouchableOpacity
        activeOpacity={0.8}
        style={[
          styles.uploadDeviceBtn,
          {
            backgroundColor: colors.primarySoft,
            borderColor: colors.primaryLight,
          },
        ]}
        onPress={() => {
          void handlePickFromDevice();
        }}
      >
        <View style={styles.uploadIconCircle}>
          <Ionicons name="cloud-upload-outline" size={22} color="#FFFFFF" />
        </View>
        <View style={styles.uploadBtnTextCol}>
          <Text style={[styles.uploadBtnTitle, { color: colors.text }]}>
            {isUploadedFile
              ? 'Cambiar imagen desde Teléfono o PC'
              : 'Subir imagen desde Teléfono o PC'}
          </Text>
          <Text
            style={[styles.uploadBtnSub, { color: colors.textSecondary }]}
          >
            {isUploadedFile && uploadedFileName
              ? `Archivo cargado: ${uploadedFileName}`
              : 'Toca aquí para abrir la galería de fotos o archivos'}
          </Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.8}
        style={[
          styles.linkToggleBtn,
          {
            backgroundColor:
              showLinkInput || isUrlImage ? colors.primarySoft : colors.card,
            borderColor:
              showLinkInput || isUrlImage ? colors.primaryLight : colors.border,
          },
        ]}
        onPress={() => {
          onError('');
          if (!showLinkInput && isUrlImage) {
            onSetTempLinkText(rawImg);
          }
          onSetShowLinkInput((prev) => !prev);
        }}
      >
        <View
          style={[
            styles.linkIconCircle,
            {
              backgroundColor:
                showLinkInput || isUrlImage ? '#0F5C41' : colors.cardAlt,
            },
          ]}
        >
          <Ionicons
            name="link-outline"
            size={20}
            color={showLinkInput || isUrlImage ? '#FFFFFF' : colors.primaryLight}
          />
        </View>
        <View style={styles.uploadBtnTextCol}>
          <Text style={[styles.uploadBtnTitle, { color: colors.text }]}>
            {isUrlImage
              ? 'Cambiar Link de imagen de referencia / portada'
              : 'Subir con Link de imagen de referencia / portada'}
          </Text>
          <Text
            style={[styles.uploadBtnSub, { color: colors.textSecondary }]}
          >
            {isUrlImage
              ? rawImg
              : 'Toca aquí para pegar un enlace https:// de la imagen'}
          </Text>
        </View>
        <Ionicons
          name={showLinkInput ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.textSecondary}
        />
      </TouchableOpacity>

      {showLinkInput && (
        <View
          style={[
            styles.linkInputBox,
            { backgroundColor: colors.cardAlt, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.linkBoxLabel, { color: colors.textSecondary }]}>
            Enlace (URL) de la imagen de portada:
          </Text>
          <View style={styles.linkInputRow}>
            <TextInput
              style={[
                styles.textInput,
                styles.linkFlexInput,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder="https://ejemplo.com/foto-celendin.jpg"
              placeholderTextColor={colors.textMuted}
              value={tempLinkText}
              onChangeText={(t) => {
                onSetTempLinkText(t);
                const clean = t.trim();
                if (IMAGE_URL_REGEX.test(clean)) {
                  onSetUploadedFileName('');
                  onChangeImagen(clean);
                } else if (!clean && !isUploadedFile) {
                  onChangeImagen('');
                }
              }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.applyLinkBtn}
              onPress={handleApplyImageLink}
            >
              <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
              <Text style={styles.applyLinkBtnText}>Usar Link</Text>
            </TouchableOpacity>
          </View>
          {tempLinkText.trim().length > 0 &&
            !IMAGE_URL_REGEX.test(tempLinkText.trim()) && (
              <Text style={styles.urlInvalidText}>
                El link debe empezar con http:// o https://
              </Text>
            )}
        </View>
      )}

      {hasValidPreview && previewSource && (
        <View style={styles.uploadedPreviewWrap}>
          <Image
            source={previewSource}
            style={[styles.urlPreview, { borderColor: colors.border }]}
            resizeMode="cover"
          />
          <Pressable
            style={styles.removeUploadedImgBtn}
            onPress={() => {
              onSetUploadedFileName('');
              onSetTempLinkText('');
              onChangeImagen('');
            }}
          >
            <Ionicons name="trash-outline" size={14} color="#FFFFFF" />
            <Text style={styles.removeUploadedImgText}>Quitar imagen</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  uploadSectionWrap: { marginTop: 8 },
  inputLabel: { fontSize: 12, fontWeight: '700', marginTop: 11, marginBottom: 5 },
  uploadDeviceBtn: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  uploadIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0F5C41',
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkToggleBtn: {
    marginTop: 10,
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  linkIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkInputBox: {
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  linkBoxLabel: { fontSize: 12, fontWeight: '700' },
  linkInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  textInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
  },
  linkFlexInput: { flex: 1 },
  applyLinkBtn: {
    height: 40,
    backgroundColor: '#0F5C41',
    borderRadius: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  applyLinkBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  uploadBtnTextCol: { flex: 1 },
  uploadBtnTitle: { fontSize: 13.5, fontWeight: '800' },
  uploadBtnSub: { fontSize: 11.5, marginTop: 2 },
  uploadedPreviewWrap: { marginTop: 10, position: 'relative' },
  urlPreview: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 8,
    backgroundColor: '#E5E7EB',
  },
  removeUploadedImgBtn: {
    position: 'absolute',
    top: 16,
    right: 10,
    backgroundColor: 'rgba(225, 29, 72, 0.92)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  removeUploadedImgText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' },
  urlInvalidText: {
    color: '#E11D48',
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 6,
  },
});
