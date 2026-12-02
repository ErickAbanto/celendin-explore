import React, { type ComponentRef, type RefObject } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { EmergencyNumberDTO, ThemeColors } from '../../types/models';

export interface SosModalProps {
  visible: boolean;
  emergencyNumbers: EmergencyNumberDTO[];
  highlightedId: string | null;
  scrollRef: RefObject<ComponentRef<typeof ScrollView> | null>;
  onRegisterItemY: (id: string, y: number) => void;
  isEn: boolean;
  colors: ThemeColors;
  onCall: (tel: string) => void;
  onClose: () => void;
}

export default function SosModal({
  visible,
  emergencyNumbers,
  highlightedId,
  scrollRef,
  onRegisterItemY,
  isEn,
  colors,
  onCall,
  onClose,
}: SosModalProps) {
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
            <View style={styles.modalTitleRow}>
              <Ionicons name="shield-checkmark" size={20} color="#F43F5E" />
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {isEn ? 'Emergency Celendín SOS' : 'Emergencias Celendín SOS'}
              </Text>
            </View>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            ref={scrollRef}
            style={styles.modalListScroll}
            contentContainerStyle={styles.modalListContent}
            showsVerticalScrollIndicator={false}
          >
            {emergencyNumbers.map((item) => {
              const isHighlighted = highlightedId === item.id;
              return (
                <View
                  key={item.id}
                  onLayout={(e) =>
                    onRegisterItemY(item.id, e.nativeEvent.layout.y)
                  }
                  style={[
                    styles.modalItem,
                    {
                      backgroundColor: colors.cardAlt,
                      borderColor: isHighlighted
                        ? colors.primaryLight
                        : colors.border,
                      borderWidth: isHighlighted ? 2 : 1,
                    },
                  ]}
                >
                  <View style={styles.modalItemText}>
                    <Text style={[styles.modalItemTitle, { color: colors.text }]}>
                      {item.titulo}
                    </Text>
                    <Text
                      style={[
                        styles.modalItemSub,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {item.detalle}
                    </Text>
                  </View>
                  <Pressable
                    style={styles.modalCallBtn}
                    onPress={() => onCall(item.tel)}
                  >
                    <Ionicons name="call" size={14} color="#FFFFFF" />
                    <Text style={styles.modalCallText}>{item.numero}</Text>
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
