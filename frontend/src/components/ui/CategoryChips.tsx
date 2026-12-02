import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../types/models';

export interface ChipItem {
  key: string;
  label: string;
  hasHeart?: boolean;
}

export interface CategoryChipsProps {
  items: ReadonlyArray<string | ChipItem>;
  selectedKey: string;
  onSelect: (key: string) => void;
  colors: ThemeColors;
  contentContainerStyle?: StyleProp<ViewStyle>;
  heartColor?: string;
}

export default function CategoryChips({
  items,
  selectedKey,
  onSelect,
  colors,
  contentContainerStyle,
  heartColor = '#E11D48',
}: CategoryChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.chipsRow, contentContainerStyle]}
    >
      {items.map((item) => {
        const key = typeof item === 'string' ? item : item.key;
        const label = typeof item === 'string' ? item : item.label;
        const hasHeart = typeof item === 'object' && Boolean(item.hasHeart);
        const active = selectedKey === key;

        return (
          <Pressable
            key={key}
            onPress={() => onSelect(key)}
            style={[
              styles.chip,
              active
                ? styles.chipActive
                : { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            {hasHeart && (
              <Ionicons
                name="heart"
                size={12}
                color={active ? '#FFE4E6' : heartColor}
                style={styles.chipHeart}
              />
            )}
            <Text
              style={[
                styles.chipText,
                { color: active ? '#FFFFFF' : colors.text },
                active && styles.chipTextActive,
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chipsRow: {
    gap: 8,
    paddingTop: 14,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chipActive: {
    backgroundColor: '#0F5C41',
    borderColor: '#0F5C41',
  },
  chipHeart: {
    marginRight: 5,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
});
