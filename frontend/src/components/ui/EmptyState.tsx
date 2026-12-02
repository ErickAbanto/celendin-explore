import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../types/models';

export interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  colors: ThemeColors;
}

export default function EmptyState({
  icon = 'compass-outline',
  title,
  actionLabel,
  onAction,
  colors,
}: EmptyStateProps) {
  return (
    <View
      style={[
        styles.emptyBox,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <Ionicons name={icon} size={34} color={colors.primaryLight} />
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
      {!!actionLabel && !!onAction && (
        <TouchableOpacity style={styles.clearFilterBtn} onPress={onAction}>
          <Text style={styles.clearFilterText}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyBox: {
    margin: 18,
    borderRadius: 18,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  clearFilterBtn: {
    marginTop: 4,
    backgroundColor: '#0F5C41',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  clearFilterText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
});
