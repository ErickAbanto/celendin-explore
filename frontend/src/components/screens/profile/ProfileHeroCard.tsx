import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { profileHeroCardStyles as styles } from './ProfileHeroCard.styles';

export interface ProfileHeroCardProps {
  isEn: boolean;
  onPressSos: () => void;
}

export default function ProfileHeroCard({
  isEn,
  onPressSos,
}: ProfileHeroCardProps) {
  return (
    <View style={styles.profileCard}>
      <View style={styles.avatarBox}>
        <Text style={styles.avatarText}>VE</Text>
      </View>

      <View style={styles.profileInfo}>
        <View style={styles.explorerBadge}>
          <Text style={styles.explorerBadgeText}>
            {isEn ? 'SHILICO EXPLORER' : 'EXPLORADOR SHILICO'}
          </Text>
        </View>
        <Text style={styles.profileName}>
          {isEn ? 'Explorer Traveler' : 'Viajero Explorador'}
        </Text>
      </View>

      <Pressable style={styles.sosBtn} onPress={onPressSos}>
        <Ionicons name="shield-outline" size={14} color="#FFFFFF" />
        <Text style={styles.sosText}>SOS</Text>
      </Pressable>
    </View>
  );
}
