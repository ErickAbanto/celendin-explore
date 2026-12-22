import { Dimensions, StyleSheet } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
export const SAVED_CARD_WIDTH = Math.min(SCREEN_WIDTH - 36, 370);
export const SAVED_CARD_GAP = 12;

export const savedCarouselStyles = StyleSheet.create({
  sectionBlock: { marginTop: 16 },
  savedSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 10,
  },
  sectionTitleText: { fontSize: 16.5, fontWeight: '800', letterSpacing: -0.3 },
  dotsRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#CBD5E1' },
  dotActive: { width: 16, backgroundColor: '#0F5C41' },
  savedCarouselContent: {
    paddingHorizontal: 18,
    gap: SAVED_CARD_GAP,
  },
  savedHeroCard: {
    width: SAVED_CARD_WIDTH,
    borderRadius: 18,
    borderWidth: 1,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  savedThumbWrap: {
    width: 84,
    height: 84,
    borderRadius: 14,
    overflow: 'hidden',
  },
  savedThumbImg: {
    width: 84,
    height: 84,
    borderRadius: 14,
    backgroundColor: '#E5E7EB',
  },
  savedCardContent: { flex: 1, justifyContent: 'space-between', gap: 4 },
  savedTopMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  savedCatLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  savedCardTitle: { fontSize: 15.5, fontWeight: '800' },
  savedDistText: { flex: 1, fontSize: 12 },
});
