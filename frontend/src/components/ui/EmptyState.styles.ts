import { StyleSheet } from 'react-native';

export const emptyStateStyles = StyleSheet.create({
  emptyBox: {
    margin: 18,
    borderRadius: 18,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  clearFilterBtn: {
    marginTop: 4,
    backgroundColor: '#0F5C41',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  clearFilterText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
});
