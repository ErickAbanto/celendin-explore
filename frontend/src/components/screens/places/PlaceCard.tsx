import React, { memo } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../../constants/i18n';
import { openGoogleMapsLocation } from '../../native/externalLinks';
import { getPlaceImageSource } from '../../utils/images';
import PlaceImage from '../../ui/PlaceImage';
import StarRatingRow from '../../ui/StarRatingRow';
import type { LanguageCode, PlaceDTO, ThemeColors } from '../../types/models';

export interface PlaceCardProps {
  item: PlaceDTO;
  saved: boolean;
  isHighlighted: boolean;
  isEn: boolean;
  language: LanguageCode;
  colors: ThemeColors;
  onLayout?: (event: LayoutChangeEvent) => void;
  onToggleSaved: (id: string) => void;
  onPressDetail: (place: PlaceDTO) => void;
}

function PlaceCard({
  item,
  saved,
  isHighlighted,
  isEn,
  language,
  colors,
  onLayout,
  onToggleSaved,
  onPressDetail,
}: PlaceCardProps) {
  const imgSource = getPlaceImageSource(item);

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.placeCard,
        {
          backgroundColor: colors.card,
          borderColor: isHighlighted ? colors.primaryLight : colors.border,
          borderWidth: isHighlighted ? 2 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.cardImgBox,
          { backgroundColor: colors.cardAlt || '#E5E7EB' },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.cardImgTouchable}
          onPress={() => onPressDetail(item)}
        >
          <PlaceImage
            source={imgSource}
            style={styles.cardImg}
            placeholderStyle={styles.noImagePlaceholder}
            iconSize={30}
            emptyText={isEn ? 'No image uploaded' : 'Sin imagen subida'}
            mutedColor={colors.textMuted}
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.heartCircle}
          activeOpacity={0.8}
          onPress={() => onToggleSaved(item.id)}
        >
          <Ionicons
            name={saved ? 'heart' : 'heart-outline'}
            size={17}
            color={saved ? '#EC2D5B' : '#FFFFFF'}
          />
        </TouchableOpacity>
      </View>

      <View style={[styles.cardBody, { backgroundColor: colors.card }]}>
        <View style={styles.cardTopMetaRow}>
          <View
            style={[
              styles.catBadgeClean,
              { backgroundColor: colors.primarySoft },
            ]}
          >
            <Text
              style={[styles.cardCategoryText, { color: colors.primaryLight }]}
            >
              {item.categoria}
            </Text>
          </View>
          <StarRatingRow
            rating={item.rating}
            size={12}
            activeColor="#F59E0B"
            mutedColor={colors.textMuted}
            textColor={colors.text}
          />
        </View>

        <Text
          style={[styles.cardTitleText, { color: colors.text }]}
          numberOfLines={2}
        >
          {item.nombre}
        </Text>

        <Text
          style={[styles.cardDesc, { color: colors.textSecondary }]}
          numberOfLines={2}
        >
          {item.desc}
        </Text>

        <View style={styles.metaPillsRow}>
          <Ionicons
            name="location-outline"
            size={13}
            color={colors.primaryLight}
          />
          <Text style={[styles.metaChip, { color: colors.textSecondary }]}>
            {item.direccionCorta || item.ubicacion}
          </Text>
          <Text style={[styles.metaDot, { color: colors.textMuted }]}>•</Text>
          <Text style={[styles.metaChip, { color: colors.primaryLight }]}>
            {item.distanciaCorta || tr('Centro', language)}
          </Text>
          <Text style={[styles.metaDot, { color: colors.textMuted }]}>•</Text>
          <Text style={[styles.metaChip, { color: '#D97706' }]}>
            {item.precioTexto || tr('Libre', language)}
          </Text>
        </View>

        <View style={styles.buttonsRow}>
          <TouchableOpacity
            style={[
              styles.detailsBtn,
              { backgroundColor: colors.cardAlt, borderColor: colors.border },
            ]}
            activeOpacity={0.85}
            onPress={() => onPressDetail(item)}
          >
            <Text style={[styles.detailsBtnText, { color: colors.text }]}>
              {isEn ? 'View details' : 'Ver detalle'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.googleMapsBtn}
            activeOpacity={0.85}
            onPress={() => openGoogleMapsLocation(item)}
          >
            <Ionicons name="navigate-outline" size={15} color="#FFFFFF" />
            <Text style={styles.googleMapsBtnText}>Google Maps</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export default memo(PlaceCard);

const styles = StyleSheet.create({
  placeCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 14,
  },
  cardImgBox: {
    width: '100%',
    height: 155,
    backgroundColor: '#E5E7EB',
    position: 'relative',
    overflow: 'hidden',
  },
  cardImgTouchable: { width: '100%', height: 155 },
  cardImg: { width: '100%', height: 155 },
  noImagePlaceholder: {
    width: '100%',
    height: 155,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  heartCircle: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(17, 24, 39, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { width: '100%', padding: 14 },
  cardTopMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  catBadgeClean: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  cardCategoryText: {
    fontSize: 10.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  cardTitleText: { fontSize: 16.5, fontWeight: '800', marginBottom: 4 },
  cardDesc: { fontSize: 12.5, lineHeight: 18 },
  metaPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  metaChip: { fontSize: 12, fontWeight: '700' },
  metaDot: { fontSize: 12 },
  buttonsRow: { marginTop: 11, flexDirection: 'row', gap: 10 },
  detailsBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsBtnText: { fontSize: 12.5, fontWeight: '700' },
  googleMapsBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#0F5C41',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  googleMapsBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
});
