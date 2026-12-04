import React, { memo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getStarIconNames } from '../utils/images';

export interface StarRatingRowProps {
  rating?: string | number | null;
  size?: number;
  activeColor?: string;
  mutedColor?: string;
  textColor?: string;
  showScore?: boolean;
  textStyle?: StyleProp<TextStyle>;
}

function StarRatingRow({
  rating,
  size = 12,
  activeColor = '#F5A623',
  mutedColor = '#9CA3AF',
  textColor = '#111827',
  showScore = true,
  textStyle,
}: StarRatingRowProps) {
  const hasRating = Number(rating || 0) > 0;
  return (
    <View style={styles.row}>
      {getStarIconNames(rating).map((iconName, idx) => (
        <Ionicons
          key={idx}
          name={iconName}
          size={size}
          color={hasRating ? activeColor : mutedColor}
        />
      ))}
      {showScore && (
        <Text style={[styles.score, { color: textColor }, textStyle]}>
          {rating || '0.0'}
        </Text>
      )}
    </View>
  );
}

export default memo(StarRatingRow);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  score: {
    fontSize: 12.5,
    fontWeight: '800',
  },
});
