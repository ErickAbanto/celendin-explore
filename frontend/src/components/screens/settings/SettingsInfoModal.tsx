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
  FAQ_ITEMS,
  HELP_CENTER_TOPICS,
  SUPPORT_EMAIL,
  getAppVersionMetadata,
} from '../../constants/settingsContent';
import SettingsBottomSheet from './SettingsBottomSheet';
import type { FeatherIconName } from './SettingsPrimitives';
import type { LanguageCode, ThemeColors } from '../../types/models';

export type SettingsModalTopic =
  | 'faq'
  | 'help'
  | 'feedback'
  | 'report'
  | 'support'
  | 'about'
  | 'privacy'
  | 'terms'
  | 'versionInfo'
  | 'releaseNotes'
  | 'checkUpdates'
  | null;

export interface SettingsInfoModalProps {
  topic: SettingsModalTopic;
  language: LanguageCode;
  darkMode: boolean;
  colors: ThemeColors;
  onClose: () => void;
  onOpenSupport?: () => void;
  onNotify?: (message: string) => void;
}

export default function SettingsInfoModal({
  topic,
  language,
  darkMode,
  colors,
  onClose,
  onOpenSupport,
  onNotify,
}: SettingsInfoModalProps) {
  const isEn = language === 'en';
  const about = ABOUT_COPY[language];
  const versionMeta = getAppVersionMetadata();

  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(
    FAQ_ITEMS[0]?.id ?? null
  );
  const [selectedCategory, setSelectedCategory] = useState(0);
  const [messageText, setMessageText] = useState('');
  const [formNotice, setFormNotice] = useState<string | null>(null);

  useEffect(() => {
    setSelectedCategory(0);
    setMessageText('');
    setFormNotice(null);
  }, [topic]);

  if (!topic) return null;

  const titleMap: Record<Exclude<SettingsModalTopic, null>, string> = {
    faq: isEn ? 'Frequently Asked Questions' : 'Preguntas frecuentes',
    help: isEn ? 'Help Center' : 'Centro de ayuda',
    feedback: isEn ? 'Send Suggestions' : 'Enviar sugerencias',
    report: isEn ? 'Report a Problem' : 'Reportar un problema',
    support: isEn ? 'Contact Support' : 'Contactar con soporte',
    about: isEn ? 'About Explora Celendín' : 'Acerca de Explora Celendín',
    privacy: isEn ? 'Privacy Policy' : 'Política de privacidad',
    terms: isEn ? 'Terms & Conditions' : 'Términos y condiciones',
    versionInfo: isEn ? 'Version & Build Details' : 'Versión y compilación',
    releaseNotes: isEn ? "What's New" : 'Novedades de la versión',
    checkUpdates: isEn ? 'Check for Updates' : 'Buscar actualizaciones',
  };

  const iconMap: Record<Exclude<SettingsModalTopic, null>, FeatherIconName> = {
    faq: 'help-circle',
    help: 'life-buoy',
    feedback: 'message-square',
    report: 'alert-triangle',
    support: 'mail',
    about: 'compass',
    privacy: 'shield',
    terms: 'file-text',
    versionInfo: 'info',
    releaseNotes: 'star',
    checkUpdates: 'refresh-cw',
  };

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
      const canOpen = await Linking.canOpenURL(mailto);
      if (canOpen) {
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

  return (
    <SettingsBottomSheet
      visible={topic !== null}
      title={titleMap[topic]}
      icon={iconMap[topic]}
      darkMode={darkMode}
      colors={colors}
      onClose={onClose}
    >
      {topic === 'faq' &&
        FAQ_ITEMS.map((item) => {
          const open = expandedFaqId === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setExpandedFaqId(open ? null : item.id)}
              style={[
                styles.subCard,
                {
                  backgroundColor: colors.cardAlt,
                  borderColor: open ? colors.primaryLight : colors.border,
                },
              ]}
            >
              <View style={styles.faqRow}>
                <Text style={[styles.faqQ, { color: colors.text }]}>
                  {isEn ? item.questionEn : item.questionEs}
                </Text>
                <Feather
                  name={open ? 'chevron-up' : 'chevron-down'}
                  size={17}
                  color={colors.primaryLight}
                />
              </View>
              {open && (
                <Text style={[styles.faqA, { color: colors.textSecondary }]}>
                  {isEn ? item.answerEn : item.answerEs}
                </Text>
              )}
            </Pressable>
          );
        })}

      {topic === 'help' && (
        <>
          {HELP_CENTER_TOPICS.map((item) => (
            <View
              key={item.id}
              style={[
                styles.subCard,
                {
                  backgroundColor: colors.cardAlt,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.helpTitleRow}>
                <Feather
                  name={item.icon}
                  size={16}
                  color={colors.primaryLight}
                />
                <Text style={[styles.helpTitle, { color: colors.text }]}>
                  {isEn ? item.titleEn : item.titleEs}
                </Text>
              </View>
              <Text style={[styles.helpBody, { color: colors.textSecondary }]}>
                {isEn ? item.bodyEn : item.bodyEs}
              </Text>
            </View>
          ))}
          {!!onOpenSupport && (
            <Pressable
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && { opacity: 0.86 },
              ]}
              onPress={onOpenSupport}
            >
              <Feather name="mail" size={16} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {isEn ? 'Contact Support Team' : 'Contactar con soporte'}
              </Text>
            </Pressable>
          )}
        </>
      )}

      {(topic === 'feedback' || topic === 'report') && (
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
            {(topic === 'feedback'
              ? feedbackCategories
              : reportCategories
            ).map((cat, idx) => {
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
      )}

      {topic === 'support' && (
        <>
          <View
            style={[
              styles.subCard,
              {
                backgroundColor: colors.cardAlt,
                borderColor: colors.border,
              },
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
                style={[
                  styles.supportMetaText,
                  { color: colors.textSecondary },
                ]}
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
              {
                backgroundColor: colors.cardAlt,
                borderColor: colors.border,
              },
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
      )}

      {topic === 'about' && (
        <>
          <View
            style={[
              styles.subCard,
              {
                backgroundColor: colors.cardAlt,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.aboutLabel, { color: colors.textMuted }]}>
              {isEn ? 'APPLICATION' : 'APLICACIÓN'}
            </Text>
            <Text style={[styles.helpTitle, { color: colors.text }]}>
              {about.name} · Celendín, Cajamarca
            </Text>
            <Text style={[styles.helpBody, { color: colors.textSecondary }]}>
              {about.description}
            </Text>
          </View>

          <View
            style={[
              styles.subCard,
              {
                backgroundColor: colors.cardAlt,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.aboutLabel, { color: colors.textMuted }]}>
              {isEn ? 'PROJECT OBJECTIVE' : 'OBJETIVO DEL PROYECTO'}
            </Text>
            <Text style={[styles.helpBody, { color: colors.textSecondary }]}>
              {about.objective}
            </Text>
          </View>

          <View
            style={[
              styles.subCard,
              {
                backgroundColor: colors.cardAlt,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.aboutLabel, { color: colors.textMuted }]}>
              {isEn ? 'DEVELOPERS' : 'DESARROLLADORES'}
            </Text>
            <Text style={[styles.helpBody, { color: colors.textSecondary }]}>
              {about.developers}
            </Text>
          </View>
        </>
      )}

      {(topic === 'privacy' || topic === 'terms') &&
        (topic === 'privacy' ? about.privacySections : about.termsSections).map(
          (sec) => (
            <View
              key={sec.title}
              style={[
                styles.subCard,
                {
                  backgroundColor: colors.cardAlt,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.helpTitle, { color: colors.text }]}>
                {sec.title}
              </Text>
              <Text style={[styles.helpBody, { color: colors.textSecondary }]}>
                {sec.body}
              </Text>
            </View>
          )
        )}

      {topic === 'versionInfo' && (
        <>
          <View
            style={[
              styles.subCard,
              {
                backgroundColor: colors.cardAlt,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.aboutLabel, { color: colors.textMuted }]}>
              {isEn ? 'INSTALLED VERSION' : 'VERSIÓN INSTALADA'}
            </Text>
            <Text style={[styles.helpTitle, { color: colors.text }]}>
              {versionMeta.appName} v{versionMeta.version}
            </Text>
          </View>

          <View
            style={[
              styles.subCard,
              {
                backgroundColor: colors.cardAlt,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.aboutLabel, { color: colors.textMuted }]}>
              {isEn ? 'INTERNAL BUILD NUMBER' : 'NÚMERO DE COMPILACIÓN INTERNO'}
            </Text>
            <Text style={[styles.helpTitle, { color: colors.text }]}>
              {isEn
                ? `Build ${versionMeta.buildNumber} (Release package identifier)`
                : `Compilación ${versionMeta.buildNumber} (Identificador técnico del paquete instalado)`}
            </Text>
            <Text style={[styles.helpBody, { color: colors.textSecondary }]}>
              {isEn
                ? 'Used to verify the exact mobile build during support or app store updates.'
                : 'Sirve para identificar la entrega exacta de la app en tienda o al solicitar soporte técnico.'}
            </Text>
          </View>

          <View
            style={[
              styles.subCard,
              {
                backgroundColor: colors.cardAlt,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.aboutLabel, { color: colors.textMuted }]}>
              {isEn ? 'LAST UPDATE DATE' : 'FECHA DE ACTUALIZACIÓN'}
            </Text>
            <Text style={[styles.helpTitle, { color: colors.text }]}>
              {isEn ? versionMeta.updatedDateEn : versionMeta.updatedDateEs}
            </Text>
          </View>
        </>
      )}

      {topic === 'releaseNotes' && (
        <View
          style={[
            styles.subCard,
            {
              backgroundColor: colors.cardAlt,
              borderColor: colors.border,
              gap: 10,
            },
          ]}
        >
          <Text style={[styles.helpTitle, { color: colors.text }]}>
            {versionMeta.appName} v{versionMeta.version}
          </Text>
          {(isEn
            ? versionMeta.releaseNotesEn
            : versionMeta.releaseNotesEs
          ).map((note) => (
            <View key={note} style={styles.noteRow}>
              <View
                style={[
                  styles.noteDot,
                  { backgroundColor: colors.primaryLight },
                ]}
              />
              <Text style={[styles.helpBody, { color: colors.textSecondary, flex: 1 }]}>
                {note}
              </Text>
            </View>
          ))}
        </View>
      )}

      {topic === 'checkUpdates' && (
        <View
          style={[
            styles.subCard,
            {
              backgroundColor: colors.cardAlt,
              borderColor: colors.primaryLight,
              gap: 8,
            },
          ]}
        >
          <View style={styles.helpTitleRow}>
            <Feather name="info" size={17} color={colors.primaryLight} />
            <Text style={[styles.helpTitle, { color: colors.text }]}>
              {isEn ? 'Update Service Status' : 'Estado del servicio de actualización'}
            </Text>
          </View>
          <Text style={[styles.helpBody, { color: colors.textSecondary }]}>
            {isEn
              ? `No automatic OTA update server is connected yet. You currently have ${versionMeta.appName} v${versionMeta.version} (Internal build ${versionMeta.buildNumber}) installed. Future releases will arrive through the app store or EAS Update.`
              : `Aún no hay un servicio de actualizaciones automáticas OTA conectado. Actualmente tienes instalada la versión ${versionMeta.version} (compilación interna ${versionMeta.buildNumber}) de ${versionMeta.appName}. Las próximas mejoras se distribuirán por tienda o EAS Update.`}
          </Text>
        </View>
      )}
    </SettingsBottomSheet>
  );
}

const styles = StyleSheet.create({
  subCard: {
    borderRadius: 15,
    borderWidth: 1,
    padding: 13,
    gap: 6,
  },
  faqRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  faqQ: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 19,
  },
  faqA: {
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 4,
  },
  helpTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  helpTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  helpBody: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  aboutLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  textArea: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    minHeight: 105,
    fontSize: 13.5,
    textAlignVertical: 'top',
  },
  noticeText: {
    fontSize: 12.5,
    fontWeight: '700',
    lineHeight: 18,
  },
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
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryBtn: {
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  supportMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 4,
  },
  supportMetaText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  noteDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 6,
  },
});
