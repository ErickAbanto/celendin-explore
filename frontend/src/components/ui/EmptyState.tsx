import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../types/models';
import { emptyStateStyles as styles } from './EmptyState.styles';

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
