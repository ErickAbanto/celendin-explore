import React, { memo, useCallback } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getPlaceImageSource } from '../../utils/images';
import PlaceImage from '../../ui/PlaceImage';
import StarRatingRow from '../../ui/StarRatingRow';
import type { SearchResultItem, ThemeColors } from '../../types/models';

export interface FeaturedCarouselProps {
  items: SearchResultItem[];
  isSearching: boolean;
  isEn: boolean;
  sectionTitle?: string;
  colors: ThemeColors;
  onPressSeeAll: () => void;
  onPressItem: (item: SearchResultItem) => void;
}

function FeaturedCarousel({
  items,
  isSearching,
  isEn,
  sectionTitle,
  colors,
  onPressSeeAll,
  onPressItem,
}: FeaturedCarouselProps) {
  const keyExtractor = useCallback(
    (item: SearchResultItem) => `static-card-${item.id}`,
    []
  );

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<SearchResultItem>) => {
      const imgSource = getPlaceImageSource(item);
      return (
        <Pressable
          style={[
            styles.featuredCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
          onPress={() => onPressItem(item)}
        >
          <View
            style={[
              styles.featuredImgBox,
              { backgroundColor: colors.cardAlt || '#E5E7EB' },
            ]}
          >
            <PlaceImage
              source={imgSource}
              style={styles.featuredImg}
              placeholderStyle={styles.featuredImg}
              iconSize={26}
              mutedColor={colors.textMuted}
            />
          </View>

          <View
            style={[
              styles.featuredCardBody,
              { backgroundColor: colors.card },
            ]}
          >
            <View style={styles.featuredMetaTopRow}>
              <View
                style={[
                  styles.catPillClean,
                  { backgroundColor: colors.primarySoft },
                ]}
              >
                <Text
                  style={[
                    styles.featuredCatText,
                    { color: colors.primaryLight },
                  ]}
                  numberOfLines={1}
                >
                  {item.categoria}
                </Text>
              </View>
              <StarRatingRow
                rating={item.rating}
                size={11}
                activeColor="#F59E0B"
                mutedColor={colors.textMuted}
                textColor={colors.text}
                textStyle={styles.ratingText}
              />
            </View>

            <Text
              style={[styles.featuredTitle, { color: colors.text }]}
              numberOfLines={1}
            >
              {item.nombre}
            </Text>

            <View style={styles.featuredFooterMeta}>
              <View style={styles.featuredDistRow}>
                <Ionicons
                  name="location-outline"
                  size={12}
                  color={colors.primaryLight}
                />
                <Text
                  style={[
                    styles.featuredDistText,
                    { color: colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {item.distanciaCorta}
                </Text>
              </View>
              <Text style={styles.featuredPriceText}>
                {item.precioTexto}
              </Text>
            </View>
          </View>
        </Pressable>
      );
    },
    [colors, onPressItem]
  );

  return (
    <View style={styles.sectionBlock}>
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitleText, { color: colors.text }]}>
          {isSearching
            ? isEn
              ? `Search results (${items.length})`
              : `Resultados de búsqueda (${items.length})`
            : sectionTitle ||
              (isEn ? 'Featured in Celendín' : 'Destacados de Celendín')}
        </Text>
        <TouchableOpacity style={styles.seeAllBtn} onPress={onPressSeeAll}>
          <Text style={[styles.seeAllText, { color: colors.primaryLight }]}>
            {isEn ? 'See all' : 'Ver todos'}
          </Text>
          <Ionicons
            name="chevron-forward"
            size={14}
            color={colors.primaryLight}
          />
        </TouchableOpacity>
      </View>

      <FlatList
        horizontal
        data={items}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.featuredCarouselContent}
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        updateCellsBatchingPeriod={50}
        windowSize={3}
        removeClippedSubviews={Platform.OS === 'android'}
      />
    </View>
  );
}

export default memo(FeaturedCarousel);

const styles = StyleSheet.create({
  sectionBlock: { marginTop: 16 },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 10,
  },
  sectionTitleText: { fontSize: 16.5, fontWeight: '800', letterSpacing: -0.3 },
  seeAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAllText: { fontSize: 12.5, fontWeight: '700' },
  featuredCarouselContent: { paddingHorizontal: 18, gap: 12 },
  featuredCard: {
    width: 232,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  featuredImgBox: {
    width: '100%',
    height: 132,
    backgroundColor: '#E5E7EB',
    position: 'relative',
    overflow: 'hidden',
  },
  featuredImg: { width: '100%', height: 132 },
  featuredCardBody: { width: '100%', padding: 13 },
  featuredMetaTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  catPillClean: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  featuredCatText: {
    fontSize: 10.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  ratingText: { fontSize: 12, fontWeight: '800' },
  featuredTitle: { fontSize: 15, fontWeight: '800' },
  featuredFooterMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  featuredDistRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  featuredDistText: { fontSize: 11.5, fontWeight: '600' },
  featuredPriceText: { color: '#D97706', fontSize: 11.5, fontWeight: '800' },
});
