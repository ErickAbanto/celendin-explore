import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { LanguageCode, ThemeColors, ThemeMode } from '../../types/models';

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

const styles = StyleSheet.create({
  section: {
    marginTop: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  rowSub: {
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 2,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryPill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  summaryPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
});
