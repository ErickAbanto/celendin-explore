import React, { type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { RootTabParamList, ThemeColors } from '../types/models';
import { screenHeaderStyles as styles } from './ScreenHeader.styles';

export interface ScreenHeaderProps {
  topInset: number;
  title: string;
  returnToTab?: keyof RootTabParamList;
  onReturn: () => void;
  colors: ThemeColors;
  children?: ReactNode;
}

export default function ScreenHeader({
  topInset,
  title,
  returnToTab,
  onReturn,
  colors,
  children,
}: ScreenHeaderProps) {
  return (
    <>
      <View style={[styles.notchBar, { height: topInset }]} />
      <View
        style={[
          styles.header,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <View style={styles.headerTitleRow}>
          {!!returnToTab && (
            <Pressable
              style={[
                styles.backOriginBtn,
                { backgroundColor: colors.primarySoft },
              ]}
              onPress={onReturn}
              hitSlop={8}
            >
              <Ionicons
                name="arrow-back"
                size={18}
                color={colors.primaryLight}
              />
            </Pressable>
          )}
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {title}
          </Text>
        </View>
        {children}
      </View>
    </>
  );
}
