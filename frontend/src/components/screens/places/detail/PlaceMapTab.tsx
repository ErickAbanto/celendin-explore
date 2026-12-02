import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { openGoogleMapsRoute } from '../../../native/externalLinks';
import MapEmbedView from '../../../ui/MapEmbedView';
import type { PlaceDTO, ThemeColors } from '../../../types/models';

export interface PlaceMapTabProps {
  place: PlaceDTO;
  iframeSrc: string;
  isEn: boolean;
  colors: ThemeColors;
}

export default function PlaceMapTab({
  place,
  iframeSrc,
  isEn,
  colors,
}: PlaceMapTabProps) {
  return (
    <View style={styles.sectionGap}>
      <MapEmbedView embedSrc={iframeSrc} colors={colors} height={220} />

      <Pressable
        style={styles.routeBtn}
        onPress={() => openGoogleMapsRoute(place)}
      >
        <Ionicons name="navigate-outline" size={17} color="#FFFFFF" />
        <Text style={styles.routeBtnText}>
          {isEn ? 'Directions in Google Maps' : 'Cómo llegar con Google Maps'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionGap: { gap: 12 },
  routeBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: '#0F5C41',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  routeBtnText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});
