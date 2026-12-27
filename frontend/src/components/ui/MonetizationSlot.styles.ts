import { StyleSheet } from 'react-native';

export const monetizationSlotStyles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  ctaPill: {
    backgroundColor: '#0F5C41',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800',
  },
});
