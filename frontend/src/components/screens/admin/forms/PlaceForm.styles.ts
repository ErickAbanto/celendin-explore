import { StyleSheet } from 'react-native';

export const placeFormStyles = StyleSheet.create({
  formSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
    marginTop: 4,
  },
  formSectionTitle: { fontSize: 12.5, fontWeight: '800' },
  inputLabel: { fontSize: 12, fontWeight: '700', marginTop: 11, marginBottom: 5 },
  textInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
  },
  textArea: { minHeight: 72, textAlignVertical: 'top' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  featuredOptionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  catChipActive: { backgroundColor: '#0F5C41', borderColor: '#0F5C41' },
  catChipText: { fontSize: 12, fontWeight: '700' },
  threeCols: { flexDirection: 'row', gap: 8 },
  col: { flex: 1 },
});
