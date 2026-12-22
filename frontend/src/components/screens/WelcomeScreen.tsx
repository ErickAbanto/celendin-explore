import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  StatusBar,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CELENDIN_HERO_IMAGE } from '../assets/media';
import { getColors } from '../styles/theme';
import { useSavedPlaces } from '../store/SavedPlacesContext';
import { welcomeScreenStyles as styles } from './WelcomeScreen.styles';

export interface WelcomeScreenProps {
  onStart?: () => void;
}

export default function WelcomeScreen({ onStart }: WelcomeScreenProps) {
  const insets = useSafeAreaInsets();
  const { darkMode, language } = useSavedPlaces();
  const C = getColors(darkMode);
  const isEn = language === 'en';

  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 4 : 16
  );
  const bottomPadding =
    Math.max(insets.bottom, Platform.OS === 'android' ? 24 : 18) + 8;

  return (
    <View style={[styles.root, { backgroundColor: C.card }]}>
      <StatusBar barStyle="light-content" />
      <View style={[styles.notchBar, { height: topInset }]} />

      <View style={styles.imageContainer}>
        <Image
          source={CELENDIN_HERO_IMAGE}
          style={styles.heroImage}
          resizeMode="cover"
        />
      </View>

      <View
        style={[
          styles.bottomSheet,
          { paddingBottom: bottomPadding, backgroundColor: C.card },
        ]}
      >
        <View style={styles.badgeRow}>
          <View style={[styles.logoBadge, { backgroundColor: C.primarySoft }]}>
            <Ionicons name="compass-outline" size={24} color={C.primaryLight} />
          </View>
          <Text style={[styles.locationText, { color: C.primaryLight }]}>
            {isEn
              ? 'Celendín, Cajamarca • 2,625 m a.s.l.'
              : 'Celendín, Cajamarca • 2,625 m s.n.m.'}
          </Text>
        </View>

        <Text style={[styles.title, { color: C.text }]}>
          Celendín <Text style={{ color: C.primaryLight }}>Explore</Text>
        </Text>

        <Text style={[styles.description, { color: C.textSecondary }]}>
          {isEn
            ? 'Geolocated tourist guide and official directory of restaurants, chocolate shops, crafts and hotels in the province of Celendín.'
            : 'Guía turística geolocalizada y directorio oficial de restaurantes, chocolaterías, artesanía y hoteles en la provincia de Celendín.'}
        </Text>

        <Pressable
          onPress={() => onStart?.()}
          style={({ pressed }) => [
            styles.ctaButton,
            pressed && styles.ctaButtonPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={isEn ? 'Start exploring' : 'Comenzar a Explorar'}
        >
          <Text style={styles.ctaText}>
            {isEn ? 'Explore Celendín' : 'Explorar Celendín'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
