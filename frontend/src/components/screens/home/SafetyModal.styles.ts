import { StyleSheet } from 'react-native';

export const safetyModalStyles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  modalCard: { borderRadius: 18, borderWidth: 1, padding: 18 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  modalBody: { fontSize: 13.5, lineHeight: 20 },
  modalCloseBtn: {
    marginTop: 14,
    backgroundColor: '#0F5C41',
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  modalCloseBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
