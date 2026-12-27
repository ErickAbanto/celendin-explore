import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MONETIZATION_CONFIG } from '../constants/monetization';
import { openWhatsAppChat } from '../native/externalLinks';
import {
  monetizationApi,
  type RemoteMonetizationConfig,
} from '../services/api';
import type { ThemeColors } from '../types/models';
import { monetizationSlotStyles as styles } from './MonetizationSlot.styles';

export interface MonetizationSlotProps {
  isEn: boolean;
  colors: ThemeColors;
}

export default function MonetizationSlot({
  isEn,
  colors,
}: MonetizationSlotProps) {
  const [remote, setRemote] = useState<RemoteMonetizationConfig | null>(null);

  useEffect(() => {
    let active = true;
    monetizationApi
      .getConfig()
      .then((cfg) => {
        if (active) setRemote(cfg);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const enabled =
    Boolean(remote?.enableSponsorBanner) ||
    MONETIZATION_CONFIG.enableSponsorBanner ||
    MONETIZATION_CONFIG.enableAdMobSlot;

  if (!enabled) return null;

  const offer = remote || MONETIZATION_CONFIG.sponsorOffer;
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
