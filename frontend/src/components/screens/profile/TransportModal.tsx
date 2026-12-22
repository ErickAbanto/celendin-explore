import React, { type ComponentRef, type RefObject } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type {
  ThemeColors,
  TransportAgencyDTO,
  TransportType,
} from '../../types/models';
import { transportModalStyles as styles } from './TransportModal.styles';

export interface TransportModalProps {
  transportModalType: TransportType | null;
  busAgencies: TransportAgencyDTO[];
  highlightedId: string | null;
  scrollRef: RefObject<ComponentRef<typeof ScrollView> | null>;
  onRegisterItemY: (id: string, y: number) => void;
  isEn: boolean;
  colors: ThemeColors;
  onClose: () => void;
}

export default function TransportModal({
  transportModalType,
  busAgencies,
  highlightedId,
  scrollRef,
  onRegisterItemY,
  isEn,
  colors,
  onClose,
}: TransportModalProps) {
  const iconName =
    transportModalType === 'autos'
      ? 'car-sport'
      : transportModalType === 'combis'
      ? 'car'
      : 'bus';

  const iconColor =
    transportModalType === 'autos'
      ? '#0284C7'
      : transportModalType === 'combis'
      ? '#107C53'
      : '#F5A623';

  const title =
    transportModalType === 'combis'
      ? isEn
        ? 'Combi Terminal to Cajamarca'
        : 'Terminal de Combis a Cajamarca'
      : transportModalType === 'autos'
      ? isEn
        ? 'Car Stand to Cajamarca'
        : 'Paradero de Autos a Cajamarca'
      : isEn
      ? 'Bus Terminals to Cajamarca'
      : 'Terminales de Buses a Cajamarca';

  return (
    <Modal
      visible={transportModalType !== null}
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
              <Ionicons name={iconName} size={20} color={iconColor} />
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {title}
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
            {busAgencies
              .filter((bus) => (bus.tipo || 'buses') === transportModalType)
              .map((bus) => {
                const busKey = bus.id || bus.empresa;
                const isHighlighted = highlightedId === busKey;
                return (
                  <View
                    key={busKey}
                    onLayout={(e) =>
                      onRegisterItemY(busKey, e.nativeEvent.layout.y)
                    }
                    style={[
                      styles.busModalItem,
                      {
                        backgroundColor: colors.cardAlt,
                        borderColor: isHighlighted
                          ? colors.primaryLight
                          : colors.border,
                        borderWidth: isHighlighted ? 2 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.modalItemTitle, { color: colors.text }]}>
                      {bus.empresa}
                    </Text>
                    <Text
                      style={[
                        styles.busRouteText,
                        { color: colors.primaryLight },
                      ]}
                    >
                      {bus.ruta}
                    </Text>
                    <Text
                      style={[
                        styles.busTerminalAddr,
                        { color: colors.textMuted },
                      ]}
                    >
                      {bus.terminal}
                    </Text>
                  </View>
                );
              })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
