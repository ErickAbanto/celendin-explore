import React, { memo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getPlaceImageSource } from '../../utils/images';
import PlaceImage from '../../ui/PlaceImage';
import StarRatingRow from '../../ui/StarRatingRow';
import type { DirectoryItemDTO, ThemeColors } from '../../types/models';

export interface DirectoryCardProps {
  item: DirectoryItemDTO;
  isHighlighted: boolean;
  isEn: boolean;
  colors: ThemeColors;
  onLayout?: (event: LayoutChangeEvent) => void;
  onPressRate: (item: DirectoryItemDTO) => void;
  onCall: (item: DirectoryItemDTO) => void;
  onWhatsApp: (item: DirectoryItemDTO) => void;
}

function DirectoryCard({
  item,
  isHighlighted,
  isEn,
  colors,
  onLayout,
  onPressRate,
  onCall,
  onWhatsApp,
}: DirectoryCardProps) {
  const imgSource = getPlaceImageSource(item);

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: isHighlighted ? colors.primaryLight : colors.border,
          borderWidth: isHighlighted ? 2 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.cardImageWrap,
          { backgroundColor: colors.cardAlt || '#E5E7EB' },
        ]}
      >
        <PlaceImage
          source={imgSource}
          style={styles.cardImage}
          placeholderStyle={styles.noImagePlaceholder}
          iconSize={28}
          emptyText={isEn ? 'No image uploaded' : 'Sin imagen subida'}
          mutedColor={colors.textMuted}
        />
      </View>

      <View style={styles.cardBody}>
        <View style={styles.topMetaRow}>
          <View
            style={[
              styles.catPillClean,
              { backgroundColor: colors.primarySoft },
            ]}
          >
            <Text style={[styles.catPillText, { color: colors.primaryLight }]}>
              {item.badge || item.categoria}
            </Text>
          </View>

          <View style={styles.metaRightRow}>
            <Text style={styles.priceCleanText}>{item.rangoPrecio}</Text>
            <Pressable onPress={() => onPressRate(item)} hitSlop={8}>
              <StarRatingRow
                rating={item.rating}
                size={12}
                activeColor="#F5A623"
                mutedColor={colors.textMuted}
                textColor={colors.text}
                textStyle={styles.ratingText}
              />
            </Pressable>
          </View>
        </View>

        <Text
          style={[styles.cardTitle, { color: colors.text }]}
          numberOfLines={1}
        >
          {item.nombre}
        </Text>

        <Text
          style={[styles.specialtyText, { color: colors.textSecondary }]}
          numberOfLines={2}
        >
          {item.especialidad}
        </Text>

        <View style={styles.addressRow}>
          <Ionicons
            name="location-outline"
            size={13}
            color={colors.textMuted}
          />
          <Text
            style={[styles.addressText, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {item.direccion}
          </Text>
        </View>

        <View style={styles.actionsRow}>
          <Pressable
            style={[
              styles.callBtn,
              { backgroundColor: colors.cardAlt, borderColor: colors.border },
            ]}
            onPress={() => onCall(item)}
          >
            <Ionicons
              name="call-outline"
              size={15}
              color={colors.primaryLight}
            />
            <Text style={[styles.callBtnText, { color: colors.text }]}>
              {isEn ? 'Call' : 'Llamar'}
            </Text>
          </Pressable>

          <Pressable
            style={styles.whatsappBtn}
            onPress={() => onWhatsApp(item)}
          >
            <Ionicons name="logo-whatsapp" size={15} color="#FFFFFF" />
            <Text style={styles.whatsappBtnText}>WhatsApp</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export default memo(DirectoryCard);

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  cardImageWrap: {
    position: 'relative',
    height: 140,
    width: '100%',
    backgroundColor: '#1F2937',
    overflow: 'hidden',
  },
  cardImage: { width: '100%', height: 140 },
  noImagePlaceholder: {
    width: '100%',
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  cardBody: { padding: 14 },
  topMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  catPillClean: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  catPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  metaRightRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  priceCleanText: { color: '#D97706', fontSize: 12, fontWeight: '800' },
  ratingText: { fontSize: 13, fontWeight: '800' },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  specialtyText: { fontSize: 12.5, lineHeight: 18, marginTop: 3 },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5 },
  addressText: { fontSize: 12, flex: 1 },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 11 },
  callBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  callBtnText: { fontSize: 12.5, fontWeight: '800' },
  whatsappBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#128C63',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  whatsappBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
});
