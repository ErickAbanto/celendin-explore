import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../types/models';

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

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 50,
    backgroundColor: 'rgba(5, 15, 12, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 28,
    borderWidth: 1.5,
    paddingVertical: 30,
    paddingHorizontal: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 14,
  },
  iconRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillBadge: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 12,
  },
  pillText: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -0.3,
    lineHeight: 26,
  },
  subtitle: {
    fontSize: 13.5,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },
});
