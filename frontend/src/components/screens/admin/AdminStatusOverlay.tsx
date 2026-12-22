import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../types/models';
import { adminStatusOverlayStyles as styles } from './AdminStatusOverlay.styles';

export type AdminNoticeType = 'welcome' | 'logout';

export interface AdminStatusNotice {
  type: AdminNoticeType;
  title: string;
  subtitle: string;
}

export interface AdminStatusOverlayProps {
  notice: AdminStatusNotice | null;
  colors: ThemeColors;
  onDismiss: () => void;
}

export default function AdminStatusOverlay({
  notice,
  colors,
  onDismiss,
}: AdminStatusOverlayProps) {
  if (!notice) return null;

  const isWelcome = notice.type === 'welcome';

  return (
    <Pressable style={styles.backdrop} onPress={onDismiss}>
      <Pressable
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: isWelcome ? '#10B981' : colors.border,
          },
        ]}
        onPress={onDismiss}
      >
        <View
          style={[
            styles.iconRing,
            {
              backgroundColor: isWelcome
                ? 'rgba(16, 185, 129, 0.14)'
                : 'rgba(15, 92, 65, 0.12)',
            },
          ]}
        >
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: isWelcome ? '#0F5C41' : '#059669' },
            ]}
          >
            <Ionicons
              name={isWelcome ? 'shield-checkmark' : 'checkmark-done'}
              size={34}
              color="#FFFFFF"
            />
          </View>
        </View>

        <View
          style={[
            styles.pillBadge,
            { backgroundColor: colors.primarySoft },
          ]}
        >
          <Text style={[styles.pillText, { color: colors.primaryLight }]}>
            {isWelcome
              ? 'CELENDÍN EXPLORE · ADMIN'
              : 'CELENDÍN EXPLORE · SEGURIDAD'}
          </Text>
        </View>

        <Text style={[styles.title, { color: colors.text }]}>
          {notice.title}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {notice.subtitle}
        </Text>
      </Pressable>
    </Pressable>
  );
}
