import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { DirectoryItemDTO, ThemeColors } from '../../types/models';

export interface RatingModalProps {
  target: DirectoryItemDTO | null;
  selectedStars: number;
  isEn: boolean;
  colors: ThemeColors;
  onSelectStar: (star: number) => void;
  onClose: () => void;
}

export default function RatingModal({
  target,
  selectedStars,
  isEn,
  colors,
  onSelectStar,
  onClose,
}: RatingModalProps) {
  return (
    <Modal
      visible={!!target}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <View
          style={[
            styles.modalCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.modalTitle, { color: colors.text }]}>
            {target?.nombre}
          </Text>
          <View style={styles.modalStarsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Pressable
                key={star}
                onPress={() => onSelectStar(star)}
                hitSlop={6}
              >
                <Ionicons
                  name={star <= selectedStars ? 'star' : 'star-outline'}
                  size={30}
                  color="#F5A623"
                />
              </Pressable>
            ))}
          </View>
          <Pressable
            style={[styles.modalCancelBtn, { borderColor: colors.border }]}
            onPress={onClose}
          >
            <Text
              style={[styles.modalCancelText, { color: colors.textSecondary }]}
            >
              {isEn ? 'Close' : 'Cerrar'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
