import { StyleSheet } from 'react-native';

export const placeMapSectionStyles = StyleSheet.create({
  formSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
  },
  formSectionTitle: { fontSize: 12.5, fontWeight: '800' },
  inputLabel: { fontSize: 12, fontWeight: '700', marginTop: 11, marginBottom: 5 },
  twoCols: { flexDirection: 'row', gap: 8 },
  col: { flex: 1 },
  inputHint: { fontSize: 11, lineHeight: 15, marginTop: 4 },
  mapPreviewSection: { marginTop: 12, gap: 6 },
  mapPreviewTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  testMapsLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  testMapsLinkText: { fontSize: 11.5, fontWeight: '800' },
  coordBtnRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  coordActionBtn: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  coordActionText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  coordOkText: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 6,
  },
  locatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 7,
  },
});
