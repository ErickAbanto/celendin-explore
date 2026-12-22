import { StyleSheet } from 'react-native';

export const settingsInfoModalStyles = StyleSheet.create({
  subCard: {
    borderRadius: 15,
    borderWidth: 1,
    padding: 13,
    gap: 6,
  },
  faqRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  faqQ: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 19,
  },
  faqA: {
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 4,
  },
  helpTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  helpTitle: { fontSize: 13.5, fontWeight: '800' },
  helpBody: { fontSize: 12.5, lineHeight: 18 },
  primaryBtn: {
    marginTop: 4,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#0F5C41',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
