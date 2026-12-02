import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MAX_REVIEWS_PER_ITEM } from '../../../constants/config';
import StarRatingRow from '../../../ui/StarRatingRow';
import type { ActionResult, PlaceDTO, ThemeColors } from '../../../types/models';

export interface PlaceReviewsTabProps {
  place: PlaceDTO;
  isEn: boolean;
  colors: ThemeColors;
  onSubmitReview: (
    placeId: string,
    rating: number,
    comentario: string,
    autor?: string
  ) => Promise<ActionResult>;
}

export default function PlaceReviewsTab({
  place,
  isEn,
  colors,
  onSubmitReview,
}: PlaceReviewsTabProps) {
  const [userRating, setUserRating] = useState(0);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [reviewStatus, setReviewStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setUserRating(0);
    setReviewerName('');
    setReviewText('');
    setReviewStatus(null);
  }, [place.id, place.nombre]);

  const reviews = Array.isArray(place.resenas) ? place.resenas : [];
  const totalReviews = place.resenasCount ?? 0;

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
              disabled={totalReviews >= MAX_REVIEWS_PER_ITEM}
              onPress={() => {
                setUserRating(star);
                setReviewStatus(null);
              }}
              hitSlop={6}
            >
              <Ionicons
                name={star <= userRating ? 'star' : 'star-outline'}
                size={22}
                color="#F5A623"
              />
            </Pressable>
          ))}
        </View>
      </View>

      {userRating > 0 && totalReviews < MAX_REVIEWS_PER_ITEM && (
        <View
          style={[
            styles.reviewFormCard,
            { backgroundColor: colors.cardAlt, borderColor: colors.border },
          ]}
        >
          <TextInput
            style={[
              styles.nameInput,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.card,
              },
            ]}
            placeholder={isEn ? 'Your name (optional)' : 'Tu nombre (opcional)'}
            placeholderTextColor={colors.textMuted}
            value={reviewerName}
            onChangeText={setReviewerName}
            maxLength={35}
          />
          <TextInput
            style={[
              styles.reviewInput,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.card,
              },
            ]}
            placeholder={isEn ? 'Short comment...' : 'Comentario breve...'}
            placeholderTextColor={colors.textMuted}
            value={reviewText}
            onChangeText={setReviewText}
            maxLength={160}
            multiline
          />
          <Pressable
            style={styles.publishReviewBtn}
            disabled={submittingReview}
            onPress={() => {
              void (async () => {
                setSubmittingReview(true);
                const result = await onSubmitReview(
                  place.id,
                  userRating,
                  reviewText,
                  reviewerName
                );
                setSubmittingReview(false);
                if (result?.ok) {
                  setReviewStatus({
                    ok: true,
                    message: isEn ? 'Review saved!' : '¡Reseña guardada!',
                  });
                  setUserRating(0);
                  setReviewerName('');
                  setReviewText('');
                }
              })();
            }}
          >
            <Text style={styles.publishReviewText}>
              {submittingReview ? '...' : isEn ? 'Publish' : 'Publicar'}
            </Text>
          </Pressable>
        </View>
      )}

      {!!reviewStatus && (
        <Text
          style={{
            color: colors.primaryLight,
            fontSize: 12.5,
            fontWeight: '700',
          }}
        >
          {reviewStatus.message}
        </Text>
      )}

      {reviews.map((rev, idx) => (
        <View
          key={`${rev.autor}-${idx}`}
          style={[
            styles.reviewCard,
            { backgroundColor: colors.cardAlt, borderColor: colors.border },
          ]}
        >
          <View style={styles.reviewTopRow}>
            <Text style={[styles.reviewAuthor, { color: colors.text }]}>
              {rev.autor}
            </Text>
            <View style={styles.reviewStarsRow}>
              {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                <Ionicons key={i} name="star" size={12} color="#F5A623" />
              ))}
            </View>
          </View>
          <Text style={[styles.reviewBody, { color: colors.textSecondary }]}>
            {rev.comentario}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionGap: { gap: 12 },
  reviewSummaryCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewScoreBig: { fontSize: 22, fontWeight: '900' },
  starsMargin: { marginTop: 2 },
  starsTapRow: { flexDirection: 'row', gap: 6 },
  reviewFormCard: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 8 },
  nameInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
  },
  reviewInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 56,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  publishReviewBtn: {
    backgroundColor: '#0F5C41',
    borderRadius: 10,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  publishReviewText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  reviewCard: { borderRadius: 12, borderWidth: 1, padding: 12 },
  reviewTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  reviewAuthor: { fontSize: 13, fontWeight: '800' },
  reviewStarsRow: { flexDirection: 'row', gap: 2 },
  reviewBody: { fontSize: 12.5, lineHeight: 18 },
});
