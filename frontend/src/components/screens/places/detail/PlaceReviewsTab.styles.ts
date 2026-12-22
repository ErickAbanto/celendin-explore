import { StyleSheet } from 'react-native';

export const placeReviewsTabStyles = StyleSheet.create({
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
