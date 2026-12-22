import React from 'react';
import {
  Pressable,
  Text,
  TouchableOpacity,
  View,
  type ImageURISource,
} from 'react-native';
import { placeHeroStyles as styles } from './PlaceHero.styles';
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
      <View style={styles.heroWrap}>
        <PlaceImage
          source={imageSource}
          style={styles.heroImage}
          placeholderStyle={styles.noHeroPlaceholder}
          iconSize={36}
          emptyText={isEn ? 'No image uploaded' : 'Sin imagen subida'}
          mutedColor="rgba(255,255,255,0.65)"
          iconColor="rgba(255,255,255,0.55)"
        />

        <View style={styles.heroTopBar}>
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
