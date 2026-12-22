import { StyleSheet } from 'react-native';

export const categoryChipsStyles = StyleSheet.create({
  chipsRow: {
    gap: 8,
    paddingTop: 14,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chipActive: {
    backgroundColor: '#0F5C41',
    borderColor: '#0F5C41',
  },
  chipHeart: {
    marginRight: 5,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
});
