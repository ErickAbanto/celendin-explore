import React, { memo } from 'react';
import {
  Image,
  Platform,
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

function PlaceImage({
  source,
  style,
  placeholderStyle,
  iconSize = 28,
  emptyText,
  mutedColor = '#9CA3AF',
  iconColor,
}: PlaceImageProps) {
  if (source) {
    return (
      <Image
        source={source}
        style={style}
        resizeMode="cover"
        resizeMethod={Platform.OS === 'android' ? 'resize' : 'auto'}
        fadeDuration={Platform.OS === 'android' ? 120 : 0}
      />
    );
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

export default memo(PlaceImage);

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
