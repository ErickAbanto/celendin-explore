import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import StarRatingRow from '../../../ui/StarRatingRow';
import type { ActionResult, PlaceDTO, ThemeColors } from '../../../types/models';

export interface PlaceReviewsTabProps {
  place: PlaceDTO;
  userRating: number;
  isEn: boolean;
  colors: ThemeColors;
  onRatePlace: (placeId: string, rating: number) => Promise<ActionResult>;
}

export default function PlaceReviewsTab({
  place,
  userRating,
  isEn,
  colors,
  onRatePlace,
}: PlaceReviewsTabProps) {
  const [savedNotice, setSavedNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setSavedNotice(false);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [place.id]);

  const handleSelectStar = (star: number) => {
    if (submitting) return;
    setSubmitting(true);
    void (async () => {
      try {
        const res = await onRatePlace(place.id, star);
        if (res?.ok) {
          setSavedNotice(true);
          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = setTimeout(() => setSavedNotice(false), 2500);
        }
      } finally {
        setSubmitting(false);
      }
    })();
  };

  return (
    <View style={styles.sectionGap}>
      <View
        style={[
          styles.reviewSummaryCard,
          { backgroundColor: colors.cardAlt, borderColor: colors.border },
        ]}
      >
        <View>
          <Text style={[styles.reviewScoreBig, { color: colors.text }]}>
            {place.rating || '0.0'}
          </Text>
          <View style={styles.starsMargin}>
            <StarRatingRow
              rating={place.rating}
              size={13}
              activeColor="#F5A623"
              mutedColor={colors.textMuted}
              showScore={false}
            />
          </View>
        </View>

        <View style={styles.starsTapRow}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Pressable
              key={star}
              disabled={submitting}
              onPress={() => handleSelectStar(star)}
              hitSlop={6}
              accessibilityLabel={`${star} estrellas`}
            >
              <Ionicons
                name={star <= userRating ? 'star' : 'star-outline'}
                size={26}
                color="#F5A623"
              />
            </Pressable>
          ))}
        </View>
      </View>

      {savedNotice && (
        <View style={styles.savedBadge}>
          <Ionicons
            name="checkmark-circle"
            size={15}
            color={colors.primaryLight}
          />
          <Text style={[styles.savedText, { color: colors.primaryLight }]}>
            {isEn ? 'Rating saved' : 'Calificación guardada'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionGap: { gap: 10 },
  reviewSummaryCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewScoreBig: { fontSize: 24, fontWeight: '900' },
  starsMargin: { marginTop: 2 },
  starsTapRow: { flexDirection: 'row', gap: 6 },
  savedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  savedText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
