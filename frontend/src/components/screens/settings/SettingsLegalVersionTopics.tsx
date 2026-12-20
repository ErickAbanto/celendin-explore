import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  ABOUT_COPY,
  getAppVersionMetadata,
} from '../../constants/settingsContent';
import type { LanguageCode, ThemeColors } from '../../types/models';

export type LegalOrVersionTopic =
  | 'about'
  | 'privacy'
  | 'terms'
  | 'versionInfo'
  | 'releaseNotes'
  | 'checkUpdates';

export interface SettingsLegalVersionTopicsProps {
  topic: LegalOrVersionTopic;
  language: LanguageCode;
  colors: ThemeColors;
}

export default function SettingsLegalVersionTopics({
  topic,
  language,
  colors,
}: SettingsLegalVersionTopicsProps) {
  const isEn = language === 'en';
  const about = ABOUT_COPY[language];
  const versionMeta = getAppVersionMetadata();

  if (topic === 'about') {
    const cards = [
      {
        label: isEn ? 'APPLICATION' : 'APLICACIÓN',
        title: `${about.name} · Celendín, Cajamarca`,
        body: about.description,
      },
      {
        label: isEn ? 'PROJECT OBJECTIVE' : 'OBJETIVO DEL PROYECTO',
        body: about.objective,
      },
      {
        label: isEn ? 'DEVELOPERS' : 'DESARROLLADORES',
        body: about.developers,
      },
    ];
    return (
      <>
        {cards.map((card) => (
          <View
            key={card.label}
            style={[
              styles.subCard,
              { backgroundColor: colors.cardAlt, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.aboutLabel, { color: colors.textMuted }]}>
              {card.label}
            </Text>
            {!!card.title && (
              <Text style={[styles.helpTitle, { color: colors.text }]}>
                {card.title}
              </Text>
            )}
            <Text style={[styles.helpBody, { color: colors.textSecondary }]}>
              {card.body}
            </Text>
          </View>
        ))}
      </>
    );
  }

  if (topic === 'privacy' || topic === 'terms') {
    const sections =
      topic === 'privacy' ? about.privacySections : about.termsSections;
    return (
      <>
        {sections.map((sec) => (
          <View
            key={sec.title}
            style={[
              styles.subCard,
              { backgroundColor: colors.cardAlt, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.helpTitle, { color: colors.text }]}>
              {sec.title}
            </Text>
            <Text style={[styles.helpBody, { color: colors.textSecondary }]}>
              {sec.body}
            </Text>
          </View>
        ))}
      </>
    );
  }

  if (topic === 'versionInfo') {
    return (
      <>
        <View
          style={[
            styles.subCard,
            { backgroundColor: colors.cardAlt, borderColor: colors.border },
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
            { backgroundColor: colors.cardAlt, borderColor: colors.border },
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
            { backgroundColor: colors.cardAlt, borderColor: colors.border },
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
    );
  }

  if (topic === 'releaseNotes') {
    const notes = isEn
      ? versionMeta.releaseNotesEn
      : versionMeta.releaseNotesEs;
    return (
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
        {notes.map((note) => (
          <View key={note} style={styles.noteRow}>
            <View
              style={[
                styles.noteDot,
                { backgroundColor: colors.primaryLight },
              ]}
            />
            <Text
              style={[
                styles.helpBody,
                { color: colors.textSecondary, flex: 1 },
              ]}
            >
              {note}
            </Text>
          </View>
        ))}
      </View>
    );
  }

  return (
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
          {isEn
            ? 'Update Service Status'
            : 'Estado del servicio de actualización'}
        </Text>
      </View>
      <Text style={[styles.helpBody, { color: colors.textSecondary }]}>
        {isEn
          ? `No automatic OTA update server is connected yet. You currently have ${versionMeta.appName} v${versionMeta.version} (Internal build ${versionMeta.buildNumber}) installed. Future releases will arrive through the app store or EAS Update.`
          : `Aún no hay un servicio de actualizaciones automáticas OTA conectado. Actualmente tienes instalada la versión ${versionMeta.version} (compilación interna ${versionMeta.buildNumber}) de ${versionMeta.appName}. Las próximas mejoras se distribuirán por tienda o EAS Update.`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  subCard: {
    borderRadius: 15,
    borderWidth: 1,
    padding: 13,
    gap: 6,
  },
  helpTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  helpTitle: { fontSize: 13.5, fontWeight: '800' },
  helpBody: { fontSize: 12.5, lineHeight: 18 },
  aboutLabel: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.5 },
  noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  noteDot: { width: 6, height: 6, borderRadius: 3, marginTop: 6 },
});
