import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { EmergencyNumberDTO, ThemeColors } from '../../types/models';

export interface SafetyModalProps {
  visible: boolean;
  emergencyNumbers: EmergencyNumberDTO[];
  isEn: boolean;
  colors: ThemeColors;
  onClose: () => void;
}

export default function SafetyModal({
  visible,
  emergencyNumbers,
  isEn,
  colors,
  onClose,
}: SafetyModalProps) {
  return (
    <Modal
      visible={visible}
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
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {isEn ? 'Celendín Emergencies' : 'Emergencias Celendín'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.modalBody, { color: colors.textSecondary }]}>
            {emergencyNumbers
              .map((e) => `• ${e.titulo}: ${e.numero}`)
              .join('\n')}
          </Text>

          <TouchableOpacity style={styles.modalCloseBtn} onPress={onClose}>
            <Text style={styles.modalCloseBtnText}>
              {isEn ? 'Close' : 'Cerrar'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
