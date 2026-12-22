import React, { type ComponentRef, type RefObject } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { EmergencyNumberDTO, ThemeColors } from '../../types/models';
import { sosModalStyles as styles } from './SosModal.styles';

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
