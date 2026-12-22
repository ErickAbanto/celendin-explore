import { StyleSheet } from 'react-native';

export const settingsControlSheetsStyles = StyleSheet.create({
  sheetCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    borderWidth: 1,
    padding: 13,
    gap: 12,
  },
  choiceIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBadgeText: {
    fontSize: 12.5,
    fontWeight: '900',
  },
  choiceTextCol: {
    flex: 1,
  },
  choiceTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  choiceDesc: {
    fontSize: 12,
    lineHeight: 16.5,
    marginTop: 2,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
