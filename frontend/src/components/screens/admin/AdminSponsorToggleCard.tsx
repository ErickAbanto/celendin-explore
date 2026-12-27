import React, { useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { monetizationApi } from '../../services/api';
import type { ThemeColors } from '../../types/models';
import { adminSponsorToggleStyles as styles } from './AdminSponsorToggleCard.styles';

export interface AdminSponsorToggleCardProps {
  colors: ThemeColors;
}

export default function AdminSponsorToggleCard({
  colors,
}: AdminSponsorToggleCardProps) {
  const [enabled, setEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    monetizationApi
      .getConfig()
      .then((cfg) => {
        if (active) setEnabled(Boolean(cfg.enableSponsorBanner));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const handleToggle = async (next: boolean) => {
    setEnabled(next);
    setSaving(true);
    setErrorMsg('');
    try {
      const updated = await monetizationApi.updateConfig({
        enableSponsorBanner: next,
      });
      setEnabled(Boolean(updated.enableSponsorBanner));
    } catch (err) {
      setEnabled(!next);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar (sube el backend actualizado a Render).'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.textCol}>
        <View style={styles.titleRow}>
          <Ionicons name="megaphone-outline" size={15} color="#D97706" />
          <Text style={[styles.title, { color: colors.text }]}>
            Banner de auspicio en Directorio
          </Text>
        </View>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {enabled
            ? 'Activado: visible en la parte superior del Directorio'
            : 'Desactivado: no se muestra a los usuarios'}
        </Text>
        {!!errorMsg && (
          <Text style={[styles.subtitle, { color: '#DC2626', fontWeight: '700' }]}>
            {errorMsg}
          </Text>
        )}
      </View>
      <Switch
        value={enabled}
        disabled={saving}
        onValueChange={handleToggle}
        trackColor={{ false: '#CBD5E1', true: '#10B981' }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}
