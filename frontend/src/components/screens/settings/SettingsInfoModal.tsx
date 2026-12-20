import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  FAQ_ITEMS,
  HELP_CENTER_TOPICS,
} from '../../constants/settingsContent';
import SettingsBottomSheet from './SettingsBottomSheet';
import SettingsSupportTopics from './SettingsSupportTopics';
import SettingsLegalVersionTopics from './SettingsLegalVersionTopics';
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

const ICON_MAP: Record<Exclude<SettingsModalTopic, null>, FeatherIconName> = {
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
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(
    FAQ_ITEMS[0]?.id ?? null
  );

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

  return (
    <SettingsBottomSheet
      visible
      title={titleMap[topic]}
      icon={ICON_MAP[topic]}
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
                { backgroundColor: colors.cardAlt, borderColor: colors.border },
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

      {(topic === 'feedback' || topic === 'report' || topic === 'support') && (
        <SettingsSupportTopics
          topic={topic}
          language={language}
          colors={colors}
          onClose={onClose}
          onNotify={onNotify}
        />
      )}

      {(topic === 'about' ||
        topic === 'privacy' ||
        topic === 'terms' ||
        topic === 'versionInfo' ||
        topic === 'releaseNotes' ||
        topic === 'checkUpdates') && (
        <SettingsLegalVersionTopics
          topic={topic}
          language={language}
          colors={colors}
        />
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
  helpTitle: { fontSize: 13.5, fontWeight: '800' },
  helpBody: { fontSize: 12.5, lineHeight: 18 },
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
});
