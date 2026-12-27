import React, { memo } from 'react';
import {
  Pressable,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { directoryCardStyles as styles } from './DirectoryCard.styles';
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
              {
                backgroundColor: item.esDestacado
                  ? '#FEF3C7'
                  : colors.primarySoft,
              },
            ]}
          >
            <Text
              style={[
                styles.catPillText,
                { color: item.esDestacado ? '#B45309' : colors.primaryLight },
              ]}
            >
              {item.esDestacado
                ? item.etiquetaPromo || (isEn ? 'Featured' : 'Recomendado')
                : item.badge || item.categoria}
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
