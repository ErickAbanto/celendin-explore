import React, { useEffect, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  ABOUT_COPY,
  SUPPORT_EMAIL,
  getAppVersionMetadata,
} from '../../constants/settingsContent';
import type { LanguageCode, ThemeColors } from '../../types/models';

export interface SettingsSupportTopicsProps {
  topic: 'feedback' | 'report' | 'support';
  language: LanguageCode;
  colors: ThemeColors;
  onClose: () => void;
  onNotify?: (message: string) => void;
}

export default function SettingsSupportTopics({
  topic,
  language,
  colors,
  onClose,
  onNotify,
}: SettingsSupportTopicsProps) {
  const isEn = language === 'en';
  const about = ABOUT_COPY[language];
  const versionMeta = getAppVersionMetadata();

  const [selectedCategory, setSelectedCategory] = useState(0);
  const [messageText, setMessageText] = useState('');
  const [formNotice, setFormNotice] = useState<string | null>(null);

  useEffect(() => {
    setSelectedCategory(0);
    setMessageText('');
    setFormNotice(null);
  }, [topic]);

  const feedbackCategories = isEn
    ? ['New place or route', 'Design & usability', 'Other suggestion']
    : ['Nuevo lugar o ruta', 'Diseño y usabilidad', 'Otra sugerencia'];

  const reportCategories = isEn
    ? ['Screen error', 'Outdated info', 'Map or link issue', 'Other']
    : [
        'Error en pantalla',
        'Dato desactualizado',
        'Fallo de mapa o enlace',
        'Otro',
      ];

  const handleSubmitEmailForm = async (kind: 'feedback' | 'report') => {
    const trimmed = messageText.trim();
    if (trimmed.length < 8) {
      setFormNotice(
        isEn
          ? 'Please describe your message in at least 8 characters.'
          : 'Por favor describe tu mensaje en al menos 8 caracteres.'
      );
      return;
    }

    const categories =
      kind === 'feedback' ? feedbackCategories : reportCategories;
    const categoryLabel = categories[selectedCategory] || categories[0];
    const subject =
      kind === 'feedback'
        ? `[Explora Celendín] Sugerencia: ${categoryLabel}`
        : `[Explora Celendín] Reporte: ${categoryLabel}`;
    const body =
      `${trimmed}\n\n---\n` +
      `App: ${versionMeta.appName} v${versionMeta.version} (Build ${versionMeta.buildNumber})\n` +
      `Plataforma: ${Platform.OS}\n` +
      `Idioma: ${language.toUpperCase()}`;

    const mailtoUrl = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;

    try {
      const supported = await Linking.canOpenURL(mailtoUrl);
      if (supported) {
        await Linking.openURL(mailtoUrl);
        onNotify?.(
          isEn
            ? 'Opening your email app with the prepared message.'
            : 'Abriendo tu app de correo con el mensaje preparado.'
        );
        onClose();
        return;
      }
    } catch {
      // Fallback below
    }

    setFormNotice(
      isEn
        ? `Message ready for ${SUPPORT_EMAIL}. No email client was detected on this device; you can email us directly.`
        : `Mensaje preparado para ${SUPPORT_EMAIL}. No se detectó una app de correo configurada; puedes escribirnos directamente.`
    );
  };

  const handleDirectEmailSupport = async () => {
    const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      isEn ? 'Explora Celendín Support' : 'Soporte Explora Celendín'
    )}`;
    try {
      if (await Linking.canOpenURL(mailto)) {
        await Linking.openURL(mailto);
        return;
      }
    } catch {
      // Fallback
    }
    setFormNotice(
      isEn
        ? `Support email: ${SUPPORT_EMAIL}`
        : `Correo de soporte: ${SUPPORT_EMAIL}`
    );
  };

  const handleShareSupportEmail = async () => {
    try {
      await Share.share({
        message: `${about.name} — ${
          isEn ? 'Support' : 'Soporte'
        }: ${SUPPORT_EMAIL}`,
      });
    } catch {
      // Cancelled
    }
  };

  if (topic === 'support') {
    return (
      <>
        <View
          style={[
            styles.subCard,
            { backgroundColor: colors.cardAlt, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.helpTitle, { color: colors.text }]}>
            {isEn ? 'Traveler Support Desk' : 'Atención al Viajero'}
          </Text>
          <Text style={[styles.helpBody, { color: colors.textSecondary }]}>
            {isEn
              ? 'Our team helps travelers and local businesses in Celendín with questions, updates and technical assistance.'
              : 'Nuestro equipo atiende consultas de viajeros, actualización de atractivos y asistencia técnica sobre la app.'}
          </Text>
          <View style={styles.supportMetaRow}>
            <Feather name="mail" size={14} color={colors.primaryLight} />
            <Text
              style={[styles.supportMetaText, { color: colors.primaryLight }]}
            >
              {SUPPORT_EMAIL}
            </Text>
          </View>
          <View style={styles.supportMetaRow}>
            <Feather name="clock" size={14} color={colors.textMuted} />
            <Text
              style={[styles.supportMetaText, { color: colors.textSecondary }]}
            >
              {isEn
                ? 'Mon – Sat · 8:00 AM – 6:00 PM (PET)'
                : 'Lunes a Sábado · 8:00 AM – 6:00 PM'}
            </Text>
          </View>
        </View>

        {!!formNotice && (
          <Text style={[styles.noticeText, { color: colors.primaryLight }]}>
            {formNotice}
          </Text>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.primaryBtn,
            pressed && { opacity: 0.86 },
          ]}
          onPress={() => {
            void handleDirectEmailSupport();
          }}
        >
          <Feather name="mail" size={16} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>
            {isEn ? 'Email Support' : 'Escribir por correo'}
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.secondaryBtn,
            { backgroundColor: colors.cardAlt, borderColor: colors.border },
            pressed && { opacity: 0.8 },
          ]}
          onPress={() => {
            void handleShareSupportEmail();
          }}
        >
          <Feather name="share-2" size={16} color={colors.primaryLight} />
          <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
            {isEn ? 'Share Contact Info' : 'Compartir contacto'}
          </Text>
        </Pressable>
      </>
    );
  }

  const categories =
    topic === 'feedback' ? feedbackCategories : reportCategories;

  return (
    <>
      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
        {topic === 'feedback'
          ? isEn
            ? 'Suggestion topic'
            : 'Tema de la sugerencia'
          : isEn
          ? 'Problem category'
          : 'Tipo de problema'}
      </Text>
      <View style={styles.chipWrap}>
        {categories.map((cat, idx) => {
          const active = selectedCategory === idx;
          return (
            <Pressable
              key={cat}
              onPress={() => setSelectedCategory(idx)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? '#0F5C41' : colors.cardAlt,
                  borderColor: active ? colors.primaryLight : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? '#FFFFFF' : colors.textSecondary },
                ]}
              >
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
        {topic === 'feedback'
          ? isEn
            ? 'Your idea or comment'
            : 'Tu idea o comentario'
          : isEn
          ? 'Describe what happened'
          : 'Describe lo ocurrido'}
      </Text>
      <TextInput
        multiline
        numberOfLines={4}
        value={messageText}
        onChangeText={(txt) => {
          setMessageText(txt);
          if (formNotice) setFormNotice(null);
        }}
        placeholder={
          topic === 'feedback'
            ? isEn
              ? 'Write your suggestion to improve Explora Celendín...'
              : 'Escribe tu sugerencia para mejorar Explora Celendín...'
            : isEn
            ? 'Tell us what went wrong and on which screen...'
            : 'Cuéntanos qué ocurrió y en qué sección...'
        }
        placeholderTextColor={colors.textMuted}
        style={[
          styles.textArea,
          {
            backgroundColor: colors.cardAlt,
            borderColor: colors.border,
            color: colors.text,
          },
        ]}
      />

      {!!formNotice && (
        <Text style={[styles.noticeText, { color: colors.primaryLight }]}>
          {formNotice}
        </Text>
      )}

      <Pressable
        style={({ pressed }) => [
          styles.primaryBtn,
          pressed && { opacity: 0.86 },
        ]}
        onPress={() => {
          void handleSubmitEmailForm(topic);
        }}
      >
        <Feather name="send" size={16} color="#FFFFFF" />
        <Text style={styles.primaryBtnText}>
          {topic === 'feedback'
            ? isEn
              ? 'Send Suggestion'
              : 'Enviar sugerencia'
            : isEn
            ? 'Send Report'
            : 'Enviar reporte'}
        </Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  subCard: {
    borderRadius: 15,
    borderWidth: 1,
    padding: 13,
    gap: 6,
  },
  helpTitle: { fontSize: 13.5, fontWeight: '800' },
  helpBody: { fontSize: 12.5, lineHeight: 18 },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipText: { fontSize: 12, fontWeight: '700' },
  textArea: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    minHeight: 105,
    fontSize: 13.5,
    textAlignVertical: 'top',
  },
  noticeText: { fontSize: 12.5, fontWeight: '700', lineHeight: 18 },
  primaryBtn: {
    marginTop: 4,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#0F5C41',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  secondaryBtn: {
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: { fontSize: 13.5, fontWeight: '700' },
  supportMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 4,
  },
  supportMetaText: { fontSize: 12.5, fontWeight: '700' },
});
