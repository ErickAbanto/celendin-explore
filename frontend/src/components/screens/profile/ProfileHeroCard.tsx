import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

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

const styles = StyleSheet.create({
  profileCard: {
    backgroundColor: '#0E4B37',
    borderRadius: 22,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarBox: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: '#F5A623',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#111827', fontSize: 18, fontWeight: '900' },
  profileInfo: { flex: 1 },
  explorerBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(245, 166, 35, 0.22)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    marginBottom: 4,
  },
  explorerBadgeText: {
    color: '#FCD34D',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  profileName: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  sosBtn: {
    backgroundColor: '#F43F5E',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  sosText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '900' },
});
