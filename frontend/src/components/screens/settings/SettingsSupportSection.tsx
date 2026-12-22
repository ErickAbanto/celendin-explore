import React from 'react';
import type { ThemeColors } from '../../types/models';
import { SettingsActionRow, SettingsSection } from './SettingsPrimitives';
import type { SettingsModalTopic } from './SettingsInfoModal';

export interface SettingsSupportSectionProps {
  isEn: boolean;
  darkMode: boolean;
  colors: ThemeColors;
  onOpenTopic: (topic: SettingsModalTopic) => void;
}

export default function SettingsSupportSection({
  isEn,
  darkMode,
  colors: C,
  onOpenTopic,
}: SettingsSupportSectionProps) {
  const items = [
    {
      icon: 'help-circle' as const,
      title: isEn ? 'Frequently Asked Questions' : 'Preguntas frecuentes',
      description: isEn
        ? 'Offline mode, favorites, transport & SOS'
        : 'Modo offline, favoritos, transporte y SOS',
      topic: 'faq' as const,
    },
    {
      icon: 'life-buoy' as const,
      title: isEn ? 'Help Center' : 'Centro de ayuda',
      description: isEn
        ? 'Quick guides to navigate Explora Celendín'
        : 'Guías rápidas para usar Explora Celendín',
      topic: 'help' as const,
    },
    {
      icon: 'message-square' as const,
      title: isEn ? 'Send Suggestions' : 'Enviar sugerencias',
      description: isEn
        ? 'Share ideas for routes or improvements'
        : 'Propón nuevos atractivos o mejoras',
      topic: 'feedback' as const,
    },
    {
      icon: 'alert-triangle' as const,
      iconColor: '#F5A623',
      title: isEn ? 'Report a Problem' : 'Reportar un problema',
      description: isEn
        ? 'Report errors or outdated info'
        : 'Informa fallos o datos desactualizados',
      topic: 'report' as const,
    },
    {
      icon: 'mail' as const,
      title: isEn ? 'Contact Support' : 'Contactar con soporte',
      description: isEn
        ? 'Direct assistance by email'
        : 'Atención directa con el equipo',
      topic: 'support' as const,
    },
  ];

  return (
    <SettingsSection
      title={isEn ? 'Help & Support' : 'Ayuda y Soporte'}
      colors={C}
    >
      {items.map((item, idx) => (
        <SettingsActionRow
          key={item.topic}
          icon={item.icon}
          iconColor={item.iconColor}
          title={item.title}
          description={item.description}
          onPress={() => onOpenTopic(item.topic)}
          isLast={idx === items.length - 1}
          darkMode={darkMode}
          colors={C}
        />
      ))}
    </SettingsSection>
  );
}
