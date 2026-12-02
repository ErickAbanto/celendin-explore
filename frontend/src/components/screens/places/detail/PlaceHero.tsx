import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ImageURISource,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PlaceImage from '../../../ui/PlaceImage';
import type { PlaceDTO, ThemeColors } from '../../../types/models';

export interface PlaceHeroProps {
  place: PlaceDTO;
  imageSource: ImageURISource | null;
  saved: boolean;
  topInset: number;
  isEn: boolean;
  colors: ThemeColors;
  onBack: () => void;
  onToggleSaved: () => void;
  onShare: () => void;
}

export default function PlaceHero({
  place,
  imageSource,
  saved,
  topInset,
  isEn,
  colors,
  onBack,
  onToggleSaved,
  onShare,
}: PlaceHeroProps) {
  return (
    <>
      <View style={[styles.heroWrap, { height: 195 + topInset }]}>
        <PlaceImage
          source={imageSource}
          style={styles.heroImage}
          placeholderStyle={styles.noHeroPlaceholder}
          iconSize={36}
          emptyText={isEn ? 'No image uploaded' : 'Sin imagen subida'}
          mutedColor="rgba(255,255,255,0.65)"
          iconColor="rgba(255,255,255,0.55)"
        />

        <View style={[styles.heroTopBar, { paddingTop: topInset + 8 }]}>
          <TouchableOpacity
            style={styles.backPillBtn}
            activeOpacity={0.85}
            hitSlop={12}
            onPress={onBack}
          >
            <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.heroTopRight}>
            <Pressable style={styles.circleBtn} onPress={onToggleSaved}>
              <Ionicons
                name={saved ? 'heart' : 'heart-outline'}
                size={20}
                color={saved ? '#F43F5E' : '#FFFFFF'}
              />
            </Pressable>
            <Pressable style={styles.circleBtn} onPress={onShare}>
              <Ionicons name="share-social-outline" size={19} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
      </View>

      <View
        style={[
          styles.titleSectionClean,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <View
          style={[styles.categoryPill, { backgroundColor: colors.primarySoft }]}
        >
          <Text
            style={[styles.categoryPillText, { color: colors.primaryLight }]}
          >
            {place.categoria}
          </Text>
        </View>
        <Text style={[styles.heroTitle, { color: colors.text }]}>
          {place.nombre}
        </Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  heroWrap: {
    position: 'relative',
    width: '100%',
    backgroundColor: '#0A2E20',
    overflow: 'hidden',
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  noHeroPlaceholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  heroTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  heroTopRight: { flexDirection: 'row', gap: 8 },
  backPillBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F5C41',
    borderWidth: 1.8,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 6,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(17, 24, 39, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleSectionClean: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 12,
  },
  categoryPill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 6,
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  heroTitle: { fontSize: 21, fontWeight: '800', letterSpacing: -0.3 },
});
