import { StyleSheet } from 'react-native';

export const placeMetricsStripStyles = StyleSheet.create({
  metricsStrip: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
  },
  metricCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 8,
    alignItems: 'center',
  },
  metricRatingText: { fontSize: 13, fontWeight: '800', marginLeft: 2 },
  metricValue: { fontSize: 13, fontWeight: '800' },
  metricLabel: { fontSize: 10.5, marginTop: 2 },
});
