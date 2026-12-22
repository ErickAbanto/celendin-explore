import React from 'react';
import { Modal, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { EmergencyNumberDTO, ThemeColors } from '../../types/models';
import { safetyModalStyles as styles } from './SafetyModal.styles';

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
