import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#0F5C41',
    paddingTop: 10,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  adminBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5A623',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    gap: 4,
    marginBottom: 4,
  },
  adminBadgeText: {
    color: '#111827',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  closeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
  },
  closeBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  headerSecondRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
    gap: 8,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DC2626',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
  },
  logoutBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  statsStrip: {
    marginTop: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statsText: {
    color: '#D1FAE5',
    fontSize: 11.5,
    fontWeight: '700',
  },
  moduleTabs: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    borderRadius: 12,
    padding: 4,
    marginTop: 12,
    gap: 4,
  },
  moduleTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 9,
    gap: 5,
  },
  moduleTabBtnActive: {
    backgroundColor: '#34D399',
  },
  moduleTabText: {
    color: '#D1FAE5',
    fontSize: 12,
    fontWeight: '800',
  },
  moduleTabTextActive: {
    color: '#111827',
  },
});
