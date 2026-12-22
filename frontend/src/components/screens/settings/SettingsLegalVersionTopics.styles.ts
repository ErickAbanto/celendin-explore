import { StyleSheet } from 'react-native';

export const settingsLegalVersionTopicsStyles = StyleSheet.create({
  subCard: {
    borderRadius: 15,
    borderWidth: 1,
    padding: 13,
    gap: 6,
  },
  helpTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  helpTitle: { fontSize: 13.5, fontWeight: '800' },
  helpBody: { fontSize: 12.5, lineHeight: 18 },
  aboutLabel: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.5 },
  noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  noteDot: { width: 6, height: 6, borderRadius: 3, marginTop: 6 },
});
