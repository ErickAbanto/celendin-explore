import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MONETIZATION_CONFIG } from '../constants/monetization';
import { openWhatsAppChat } from '../native/externalLinks';
import type { ThemeColors } from '../types/models';
import { monetizationSlotStyles as styles } from './MonetizationSlot.styles';

export interface MonetizationSlotProps {
  isEn: boolean;
  colors: ThemeColors;
}

/**
 * Espacio modular preparado para monetización (auspicios locales o AdMob).
 * Permanece oculto mientras enableSponsorBanner y enableAdMobSlot estén en false.
 */
export default function MonetizationSlot({
  isEn,
  colors,
}: MonetizationSlotProps) {
  if (
    !MONETIZATION_CONFIG.enableSponsorBanner &&
    !MONETIZATION_CONFIG.enableAdMobSlot
  ) {
    return null;
  }

  const offer = MONETIZATION_CONFIG.sponsorOffer;
  const handlePress = () => {
    void openWhatsAppChat(
      offer.whatsappPhone,
      isEn
        ? `Hello, I'm interested in sponsoring on ${MONETIZATION_CONFIG.referralSourceName}.`
        : `Hola, me interesa anunciar mi negocio en ${MONETIZATION_CONFIG.referralSourceName}.`
    );
  };

  return (
    <Pressable
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
      onPress={handlePress}
    >
      <View style={styles.textCol}>
        <View style={styles.badgeRow}>
          <Ionicons name="megaphone-outline" size={13} color="#D97706" />
          <Text style={[styles.badgeText, { color: '#D97706' }]}>
            {isEn ? offer.badgeEn : offer.badgeEs}
          </Text>
        </View>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {isEn ? offer.titleEn : offer.titleEs}
        </Text>
        <Text
          style={[styles.subtitle, { color: colors.textSecondary }]}
          numberOfLines={1}
        >
          {isEn ? offer.subtitleEn : offer.subtitleEs}
        </Text>
      </View>
      <View style={styles.ctaPill}>
        <Text style={styles.ctaText}>{isEn ? 'Info' : 'Ver'}</Text>
      </View>
    </Pressable>
  );
}
