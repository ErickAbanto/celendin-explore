import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { LanguageCode, ThemeColors, TransportType } from '../../types/models';

export interface PreferencesCardProps {
  darkMode: boolean;
  language: LanguageCode;
  isEn: boolean;
  colors: ThemeColors;
  onToggleDarkMode: (value: boolean) => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onOpenTransport: (type: TransportType) => void;
}

export default function PreferencesCard({
  darkMode,
  language,
  isEn,
  colors,
  onToggleDarkMode,
  onChangeLanguage,
  onOpenTransport,
}: PreferencesCardProps) {
  const langs: readonly LanguageCode[] = ['es', 'en'];

  return (
    <View
      style={[
        styles.settingsCard,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>
          {isEn ? 'Dark Mode' : 'Tema Oscuro'}
        </Text>
        <Switch
          value={darkMode}
          onValueChange={onToggleDarkMode}
          trackColor={{ false: '#CBD5E1', true: '#107C53' }}
          thumbColor="#FFFFFF"
        />
      </View>

      <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>
          {isEn ? 'Guide Language' : 'Idioma de la Guía'}
        </Text>
        <View style={styles.langSwitchRow}>
          {langs.map((code) => {
            const active = language === code;
            return (
              <Pressable
                key={code}
                style={[
                  styles.langBtn,
                  active
                    ? styles.langBtnActive
                    : { backgroundColor: darkMode ? '#1F2937' : '#E5E7EB' },
                ]}
                onPress={() => onChangeLanguage(code)}
              >
                <Text
                  style={[
                    styles.langBtnText,
                    {
                      color: active
                        ? '#FFFFFF'
                        : darkMode
                        ? '#D1D5DB'
                        : '#4B5563',
                    },
                  ]}
                >
                  {code.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Pressable
        style={[styles.settingRow, { borderBottomColor: colors.border }]}
        onPress={() => onOpenTransport('buses')}
      >
        <View style={styles.busTextCol}>
          <Text style={[styles.settingLabel, { color: colors.text }]}>
            {isEn
              ? 'Bus Terminals to Cajamarca'
              : 'Terminales de Buses a Cajamarca'}
          </Text>
          <Text style={[styles.busSub, { color: colors.textSecondary }]}>
            {isEn
              ? 'Daily departures from 4:00 AM (2h 30m paved road)'
              : 'Salidas diarias desde las 4:00 AM (2h 30m vía asfaltada)'}
          </Text>
        </View>
        <Ionicons name="bus-outline" size={22} color="#F5A623" />
      </Pressable>

      <Pressable
        style={[styles.settingRow, { borderBottomColor: colors.border }]}
        onPress={() => onOpenTransport('combis')}
      >
        <View style={styles.busTextCol}>
          <Text style={[styles.settingLabel, { color: colors.text }]}>
            {isEn
              ? 'Combi Terminal to Cajamarca'
              : 'Terminal de Combis a Cajamarca'}
          </Text>
          <Text style={[styles.busSub, { color: colors.textSecondary }]}>
            {isEn
              ? 'Frequent departures from 5:00 AM · Jr. Cáceres & Av. Amazonas'
              : 'Salidas continuas desde las 5:00 AM · Jr. Cáceres y Av. Amazonas'}
          </Text>
        </View>
        <Ionicons name="car-outline" size={22} color="#107C53" />
      </Pressable>

      <Pressable
        style={[styles.settingRow, styles.settingRowLast]}
        onPress={() => onOpenTransport('autos')}
      >
        <View style={styles.busTextCol}>
          <Text style={[styles.settingLabel, { color: colors.text }]}>
            {isEn
              ? 'Car Stand to Cajamarca'
              : 'Paradero de Autos a Cajamarca'}
          </Text>
          <Text style={[styles.busSub, { color: colors.textSecondary }]}>
            {isEn
              ? 'Direct shared cars (~2h via paved road)'
              : 'Autos colectivos directos (~2h vía asfaltada PE-08B)'}
          </Text>
        </View>
        <Ionicons name="car-sport-outline" size={22} color="#0284C7" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  settingsCard: {
    marginTop: 18,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  settingRowLast: { borderBottomWidth: 0 },
  settingLabel: { fontSize: 13.5, fontWeight: '800', flex: 1, paddingRight: 10 },
  langSwitchRow: { flexDirection: 'row', gap: 6 },
  langBtn: { borderRadius: 8, paddingHorizontal: 11, paddingVertical: 6 },
  langBtnActive: { backgroundColor: '#0F5C41' },
  langBtnText: { fontSize: 12, fontWeight: '800' },
  busTextCol: { flex: 1, paddingRight: 10 },
  busSub: { fontSize: 11.5, marginTop: 2 },
});
