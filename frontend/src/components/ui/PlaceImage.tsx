import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  type ImageStyle,
  type ImageURISource,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export interface PlaceImageProps {
  source: ImageURISource | null;
  style?: StyleProp<ImageStyle>;
  placeholderStyle?: StyleProp<ViewStyle>;
  iconSize?: number;
  emptyText?: string;
  mutedColor?: string;
  iconColor?: string;
}

export default function PlaceImage({
  source,
  style,
  placeholderStyle,
  iconSize = 28,
  emptyText,
  mutedColor = '#9CA3AF',
  iconColor,
}: PlaceImageProps) {
  if (source) {
    return <Image source={source} style={style} resizeMode="cover" />;
  }

  return (
    <View style={[styles.placeholder, placeholderStyle]}>
      <Ionicons
        name="image-outline"
        size={iconSize}
        color={iconColor || mutedColor}
      />
      {!!emptyText && (
        <Text style={[styles.emptyText, { color: mutedColor }]}>
          {emptyText}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  emptyText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});
