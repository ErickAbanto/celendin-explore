import { StyleSheet } from 'react-native';

export const ratingModalStyles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    alignItems: 'center',
    gap: 10,
  },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  modalStarsRow: { flexDirection: 'row', gap: 10, paddingVertical: 4 },
  modalCancelBtn: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 7,
  },
  modalCancelText: { fontSize: 12.5, fontWeight: '700' },
});
