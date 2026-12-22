import { StyleSheet } from 'react-native';

export const sosModalStyles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.5)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 10,
    maxHeight: '80%',
  },
  modalListScroll: { maxHeight: 380 },
  modalListContent: { gap: 10 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  modalTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  modalTitle: { fontSize: 16.5, fontWeight: '900' },
  modalItem: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  modalItemText: { flex: 1 },
  modalItemTitle: { fontSize: 13.5, fontWeight: '800' },
  modalItemSub: { fontSize: 11.5, marginTop: 2 },
  modalCallBtn: {
    backgroundColor: '#0F5C41',
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  modalCallText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
});
