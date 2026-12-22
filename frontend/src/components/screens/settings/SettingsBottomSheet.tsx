import React, { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { settingsBottomSheetStyles as styles } from './SettingsBottomSheet.styles';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import type { FeatherIconName } from './SettingsPrimitives';
import type { ThemeColors } from '../../types/models';

export interface SettingsBottomSheetProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  icon: FeatherIconName;
  darkMode: boolean;
  colors: ThemeColors;
  onClose: () => void;
  children: ReactNode;
}

export default function SettingsBottomSheet({
  visible,
  title,
  subtitle,
  icon,
  darkMode,
  colors,
  onClose,
  children,
}: SettingsBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 20);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              paddingBottom: bottomPad,
            },
          ]}
        >
          <View style={styles.handleWrap}>
            <View
              style={[
                styles.handle,
                { backgroundColor: darkMode ? '#2B3F36' : '#CBD5E1' },
              ]}
            />
          </View>

          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={styles.titleRow}>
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
                <Feather name={icon} size={18} color={colors.primaryLight} />
              </View>
              <View style={styles.titleCol}>
                <Text style={[styles.title, { color: colors.text }]}>
                  {title}
                </Text>
                {!!subtitle && (
                  <Text
                    style={[styles.subtitle, { color: colors.textSecondary }]}
                    numberOfLines={2}
                  >
                    {subtitle}
                  </Text>
                )}
              </View>
            </View>

            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              style={({ pressed }) => [
                styles.closeBtn,
                { backgroundColor: colors.cardAlt },
                pressed && { opacity: 0.72 },
              ]}
            >
              <Feather name="x" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
