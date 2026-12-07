import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import type { ThemeColors, TransportType } from '../../types/models';

export interface TransportSectionCardProps {
  isEn: boolean;
  darkMode: boolean;
  colors: ThemeColors;
  onOpenTransport: (type: TransportType) => void;
}

export default function TransportSectionCard({
  isEn,
  darkMode,
  colors,
  onOpenTransport,
}: TransportSectionCardProps) {
  const rows: readonly {
    type: TransportType;
    title: string;
    subtitle: string;
    icon: React.ComponentProps<typeof Ionicons>['name'];
    iconColor: string;
    iconBg: string;
  }[] = [
    {
      type: 'buses',
      title: isEn
        ? 'Bus Terminals to Cajamarca'
        : 'Terminales de Buses a Cajamarca',
      subtitle: isEn
        ? 'From 4:00 AM · 2h 30m paved road'
        : 'Desde las 4:00 AM · 2h 30m',
      icon: 'bus-outline',
      iconColor: '#F5A623',
      iconBg: darkMode ? 'rgba(245, 166, 35, 0.14)' : '#FEF3C7',
    },
    {
      type: 'combis',
      title: isEn
        ? 'Combi Terminal to Cajamarca'
        : 'Terminal de Combis a Cajamarca',
      subtitle: isEn
        ? 'From 5:00 AM · Jr. Cáceres'
        : 'Desde las 5:00 AM · Jr. Cáceres',
      icon: 'car-outline',
      iconColor: darkMode ? '#34D399' : '#107C53',
      iconBg: darkMode ? 'rgba(52, 211, 153, 0.14)' : '#E6F4EE',
    },
    {
      type: 'autos',
      title: isEn
        ? 'Car Stand to Cajamarca'
        : 'Paradero de Autos a Cajamarca',
      subtitle: isEn
        ? 'Direct shared cars · ~2h'
        : 'Colectivos directos · ~2h',
      icon: 'car-sport-outline',
      iconColor: '#38BDF8',
      iconBg: darkMode ? 'rgba(56, 189, 248, 0.14)' : '#E0F2FE',
    },
  ];

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Ionicons name="bus-outline" size={14} color={colors.primaryLight} />
        <Text style={[styles.sectionTitle, { color: colors.primaryLight }]}>
          {isEn ? 'TRANSPORT TO CAJAMARCA' : 'TRANSPORTE A CAJAMARCA'}
        </Text>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        {rows.map((item, idx) => {
          const isLast = idx === rows.length - 1;
          return (
            <Pressable
              key={item.type}
              onPress={() => onOpenTransport(item.type)}
              accessibilityRole="button"
              accessibilityLabel={item.title}
              style={({ pressed }) => [
                styles.row,
                !isLast && {
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                },
                pressed && { opacity: 0.76 },
              ]}
            >
              <View style={[styles.iconBox, { backgroundColor: item.iconBg }]}>
                <Ionicons name={item.icon} size={19} color={item.iconColor} />
              </View>

              <View style={styles.textCol}>
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  {item.title}
                </Text>
                <Text
                  style={[styles.rowSub, { color: colors.textSecondary }]}
                >
                  {item.subtitle}
                </Text>
              </View>

              <Feather
                name="chevron-right"
                size={18}
                color={colors.textMuted}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  rowSub: {
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 2,
  },
});
