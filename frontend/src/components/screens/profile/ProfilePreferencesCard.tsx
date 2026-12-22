import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { LanguageCode, ThemeColors, ThemeMode } from '../../types/models';
import { profilePreferencesCardStyles as styles } from './ProfilePreferencesCard.styles';

export interface ProfilePreferencesCardProps {
  themeMode: ThemeMode;
  language: LanguageCode;
  isEn: boolean;
  darkMode: boolean;
  colors: ThemeColors;
  onOpenSettings: () => void;
  onOpenWelcome: () => void;
}

export default function ProfilePreferencesCard({
  themeMode,
  language,
  isEn,
  darkMode,
  colors,
  onOpenSettings,
  onOpenWelcome,
}: ProfilePreferencesCardProps) {
  const themeLabel =
    themeMode === 'dark'
      ? isEn
        ? 'Dark'
        : 'Oscuro'
      : themeMode === 'light'
      ? isEn
        ? 'Light'
        : 'Claro'
      : isEn
      ? 'System'
      : 'Sistema';

  const summaryBadge = `${themeLabel} · ${language.toUpperCase()}`;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Feather name="sliders" size={14} color={colors.primaryLight} />
        <Text style={[styles.sectionTitle, { color: colors.primaryLight }]}>
          {isEn ? 'PREFERENCES' : 'PREFERENCIAS'}
        </Text>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Pressable
          onPress={onOpenSettings}
          accessibilityRole="button"
          accessibilityLabel={
            isEn ? 'Open app settings' : 'Abrir configuración de la aplicación'
          }
          style={({ pressed }) => [
            styles.row,
            { borderBottomWidth: 1, borderBottomColor: colors.border },
            pressed && { opacity: 0.76 },
          ]}
        >
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: darkMode
                  ? 'rgba(52, 211, 153, 0.14)'
                  : colors.primarySoft,
              },
            ]}
          >
            <Feather name="settings" size={18} color={colors.primaryLight} />
          </View>

          <View style={styles.textCol}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>
              {isEn ? 'App Settings' : 'Configuración'}
            </Text>
            <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
              {isEn
                ? 'Theme, language, notifications & permissions'
                : 'Tema, idioma, notificaciones y permisos'}
            </Text>
          </View>

          <View style={styles.rightCluster}>
            <View
              style={[
                styles.summaryPill,
                {
                  backgroundColor: darkMode
                    ? 'rgba(52, 211, 153, 0.14)'
                    : colors.primarySoft,
                },
              ]}
            >
              <Text
                style={[styles.summaryPillText, { color: colors.primaryLight }]}
              >
                {summaryBadge}
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.textMuted} />
          </View>
        </Pressable>

        <Pressable
          onPress={onOpenWelcome}
          accessibilityRole="button"
          accessibilityLabel={
            isEn
              ? 'View Welcome Screen Again'
              : 'Volver a ver Pantalla de Bienvenida'
          }
          style={({ pressed }) => [
            styles.row,
            pressed && { opacity: 0.76 },
          ]}
        >
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: darkMode
                  ? 'rgba(209, 213, 219, 0.1)'
                  : '#F1F5F9',
              },
            ]}
          >
            <Feather
              name="refresh-cw"
              size={17}
              color={colors.textSecondary}
            />
          </View>

          <View style={styles.textCol}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>
              {isEn
                ? 'View Welcome Screen Again'
                : 'Volver a ver Pantalla de Bienvenida'}
            </Text>
            <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
              {isEn ? 'App introduction' : 'Presentación inicial'}
            </Text>
          </View>

          <Feather name="chevron-right" size={18} color={colors.textMuted} />
        </Pressable>
      </View>
    </View>
  );
}
