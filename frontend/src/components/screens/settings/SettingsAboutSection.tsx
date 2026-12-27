import React from 'react';
import { Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  ABOUT_COPY,
  getAppVersionMetadata,
  getCopyrightNotice,
  getThirdPartyImagesNotice,
} from '../../constants/settingsContent';
import type { LanguageCode, ThemeColors } from '../../types/models';
import { SettingsActionRow, SettingsSection } from './SettingsPrimitives';
import type { SettingsModalTopic } from './SettingsInfoModal';
import { settingsScreenStyles as styles } from './SettingsScreen.styles';

export interface SettingsAboutSectionProps {
  isEn: boolean;
  language: LanguageCode;
  darkMode: boolean;
  colors: ThemeColors;
  onOpenTopic: (topic: SettingsModalTopic) => void;
}

export default function SettingsAboutSection({
  isEn,
  language,
  darkMode,
  colors: C,
  onOpenTopic,
}: SettingsAboutSectionProps) {
  const about = ABOUT_COPY[language];
  const versionMeta = getAppVersionMetadata();

  return (
    <>
      <SettingsSection
        title={isEn ? 'About the App' : 'Acerca de la Aplicación'}
        colors={C}
      >
        <View style={[styles.aboutTopCard, { borderBottomColor: C.border }]}>
          <View style={styles.aboutLogoBox}>
            <Feather name="compass" size={20} color="#34D399" />
          </View>
          <View style={styles.aboutTextCol}>
            <Text style={[styles.aboutName, { color: C.text }]}>
              {about.name}
            </Text>
            <Text
              style={[styles.aboutShortDesc, { color: C.textSecondary }]}
              numberOfLines={2}
            >
              {about.description}
            </Text>
          </View>
        </View>

        <SettingsActionRow
          icon="info"
          title={
            isEn
              ? 'Project objective & developers'
              : 'Objetivo del proyecto y desarrolladores'
          }
          onPress={() => onOpenTopic('about')}
          darkMode={darkMode}
          colors={C}
        />
        <SettingsActionRow
          icon="shield"
          title={isEn ? 'Privacy Policy' : 'Política de privacidad'}
          onPress={() => onOpenTopic('privacy')}
          darkMode={darkMode}
          colors={C}
        />
        <SettingsActionRow
          icon="file-text"
          title={isEn ? 'Terms & Conditions' : 'Términos y condiciones'}
          onPress={() => onOpenTopic('terms')}
          isLast
          darkMode={darkMode}
          colors={C}
        />
      </SettingsSection>

      <SettingsSection
        title={isEn ? 'Version & Updates' : 'Versión y Actualizaciones'}
        colors={C}
      >
        <SettingsActionRow
          icon="layers"
          title={
            isEn
              ? 'Installed version & build'
              : 'Versión y compilación instalada'
          }
          description={
            isEn
              ? `Internal build ${versionMeta.buildNumber} · Updated ${versionMeta.updatedDateEn}`
              : `Compilación interna ${versionMeta.buildNumber} · ${versionMeta.updatedDateEs}`
          }
          badgeText={`v${versionMeta.version}`}
          badgeTone="emerald"
          onPress={() => onOpenTopic('versionInfo')}
          darkMode={darkMode}
          colors={C}
        />
        <SettingsActionRow
          icon="star"
          title={isEn ? "What's new in this version" : 'Novedades de la versión'}
          description={
            isEn
              ? 'View recent improvements and features'
              : 'Consulta las mejoras incluidas en esta entrega'
          }
          onPress={() => onOpenTopic('releaseNotes')}
          darkMode={darkMode}
          colors={C}
        />
        <SettingsActionRow
          icon="refresh-cw"
          title={isEn ? 'Check for updates' : 'Buscar actualizaciones'}
          description={
            isEn
              ? 'Check app update service availability'
              : 'Verifica la disponibilidad de nuevas versiones'
          }
          onPress={() => onOpenTopic('checkUpdates')}
          isLast
          darkMode={darkMode}
          colors={C}
        />
      </SettingsSection>

      <Text
        style={{
          textAlign: 'center',
          fontSize: 11.5,
          fontWeight: '700',
          color: C.textSecondary,
          marginTop: 14,
        }}
      >
        {getCopyrightNotice(isEn)}
      </Text>
      <Text
        style={{
          textAlign: 'center',
          fontSize: 10.5,
          color: C.textMuted,
          marginTop: 4,
          marginBottom: 6,
          paddingHorizontal: 12,
        }}
      >
        {getThirdPartyImagesNotice(isEn)}
      </Text>
    </>
  );
}
