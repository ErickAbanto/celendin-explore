import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { adminHeaderStyles as styles } from './AdminHeader.styles';
import { Ionicons } from '@expo/vector-icons';
import { ROUTE_TABS } from '../../constants/adminDefaults';
import type { AdminSessionUserDTO, AdminStatsDTO } from '@shared/types';
import type { AdminTab } from '../../types/models';

export interface AdminHeaderProps {
  isUnlocked: boolean;
  adminUser: AdminSessionUserDTO | null;
  adminStats: AdminStatsDTO | null;
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  onLogout: () => void;
  onClose: () => void;
}

export default function AdminHeader({
  isUnlocked,
  adminUser,
  adminStats,
  activeTab,
  onSelectTab,
  onLogout,
  onClose,
}: AdminHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.headerTopRow}>
        <View style={styles.adminBadge}>
          <Ionicons name="shield-checkmark" size={12} color="#111827" />
          <Text style={styles.adminBadgeText}>MODO ADMINISTRADOR</Text>
        </View>

        {isUnlocked ? (
          <Pressable
            style={styles.logoutBtn}
            accessibilityLabel="Cerrar sesión"
            onPress={onLogout}
          >
            <Ionicons name="log-out-outline" size={15} color="#FFFFFF" />
            <Text style={styles.logoutBtnText}>Cerrar sesión</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={16} color="#FFFFFF" />
            <Text style={styles.closeBtnText}>Salir</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.headerSecondRow}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          Panel de Control
        </Text>
      </View>

      {isUnlocked && adminStats && (
        <View style={styles.statsStrip}>
          <Text style={styles.statsText}>
            {adminUser?.email} · {adminStats.placesCount} lugares ·{' '}
            {adminStats.directoryCount} directorio · {adminStats.totalReviews}{' '}
            reseñas
          </Text>
        </View>
      )}

      {isUnlocked && (
        <View style={styles.moduleTabs}>
          {ROUTE_TABS.map((rt) => {
            const active = activeTab === rt.key;
            return (
              <Pressable
                key={rt.key}
                style={[
                  styles.moduleTabBtn,
                  active && styles.moduleTabBtnActive,
                ]}
                onPress={() => onSelectTab(rt.key)}
              >
                <Ionicons
                  name={rt.icon}
                  size={14}
                  color={active ? '#111827' : '#D1FAE5'}
                />
                <Text
                  style={[
                    styles.moduleTabText,
                    active && styles.moduleTabTextActive,
                  ]}
                >
                  {rt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}
