import React, { type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { ThemeColors } from '../../types/models';

export type FeatherIconName = ComponentProps<typeof Feather>['name'];

export interface SettingsSectionProps {
  title: string;
  subtitle?: string;
  colors: ThemeColors;
  children: ReactNode;
}

export function SettingsSection({
  title,
  subtitle,
  colors,
  children,
}: SettingsSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.primaryLight }]}>
          {title}
        </Text>
        {!!subtitle && (
          <Text style={[styles.sectionSub, { color: colors.textMuted }]}>
            {subtitle}
          </Text>
        )}
      </View>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

export interface SettingsSwitchRowProps {
  icon: FeatherIconName;
  iconColor?: string;
  title: string;
  description: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
  isLast?: boolean;
  darkMode: boolean;
  colors: ThemeColors;
}

export function SettingsSwitchRow({
  icon,
  iconColor,
  title,
  description,
  value,
  onValueChange,
  disabled = false,
  isLast = false,
  darkMode,
  colors,
}: SettingsSwitchRowProps) {
  const accent = iconColor || colors.primaryLight;
  return (
    <View
      style={[
        styles.row,
        !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border },
        disabled && { opacity: 0.6 },
      ]}
    >
      <View
        style={[
          styles.iconBox,
          {
            backgroundColor: darkMode
              ? 'rgba(52, 211, 153, 0.12)'
              : colors.primarySoft,
          },
        ]}
      >
        <Feather name={icon} size={17} color={accent} />
      </View>

      <View style={styles.rowTextCol}>
        <Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>
          {description}
        </Text>
      </View>

      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{
          false: darkMode ? '#263830' : '#CBD5E1',
          true: darkMode ? '#107C53' : '#0F5C41',
        }}
        thumbColor={value ? (darkMode ? '#34D399' : '#FFFFFF') : '#F8FAFC'}
        ios_backgroundColor={darkMode ? '#263830' : '#CBD5E1'}
      />
    </View>
  );
}

export interface SettingsActionRowProps {
  icon: FeatherIconName;
  iconColor?: string;
  title: string;
  description?: string;
  badgeText?: string;
  badgeTone?: 'emerald' | 'amber' | 'neutral';
  onPress: () => void;
  isLast?: boolean;
  darkMode: boolean;
  colors: ThemeColors;
}

export function SettingsActionRow({
  icon,
  iconColor,
  title,
  description,
  badgeText,
  badgeTone = 'neutral',
  onPress,
  isLast = false,
  darkMode,
  colors,
}: SettingsActionRowProps) {
  const accent = iconColor || colors.primaryLight;

  const badgeColors =
    badgeTone === 'emerald'
      ? {
          bg: darkMode ? 'rgba(52, 211, 153, 0.16)' : '#E6F4EE',
          fg: darkMode ? '#34D399' : '#0F5C41',
        }
      : badgeTone === 'amber'
      ? {
          bg: darkMode ? 'rgba(251, 191, 36, 0.16)' : '#FEF3C7',
          fg: darkMode ? '#FBBF24' : '#B45309',
        }
      : {
          bg: darkMode ? '#1C2B25' : '#F1F5F9',
          fg: colors.textSecondary,
        };

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border },
        pressed && { opacity: 0.75 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <View
        style={[
          styles.iconBox,
          {
            backgroundColor: darkMode
              ? 'rgba(52, 211, 153, 0.12)'
              : colors.primarySoft,
          },
        ]}
      >
        <Feather name={icon} size={17} color={accent} />
      </View>

      <View style={styles.rowTextCol}>
        <Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text>
        {!!description && (
          <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>
            {description}
          </Text>
        )}
      </View>

      <View style={styles.rightWrap}>
        {!!badgeText && (
          <View style={[styles.badge, { backgroundColor: badgeColors.bg }]}>
            <Text style={[styles.badgeText, { color: badgeColors.fg }]}>
              {badgeText}
            </Text>
          </View>
        )}
        <Feather name="chevron-right" size={18} color={colors.textMuted} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 20,
  },
  sectionHeader: {
    paddingHorizontal: 2,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  sectionSub: {
    fontSize: 12,
    marginTop: 2,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 13,
    gap: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextCol: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 19,
  },
  rowDesc: {
    fontSize: 12,
    lineHeight: 16.5,
    marginTop: 2,
  },
  rightWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
});
