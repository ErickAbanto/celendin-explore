import React from 'react';
import { Platform, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/HomeScreen';
import LugaresScreen from '../screens/LugaresScreen';
import PortfolioScreen from '../screens/PortfolioScreen';
import ContactScreen from '../screens/ContactScreen';
import { COLORS } from '../styles/theme';
import { useSavedPlaces } from '../store/SavedPlacesContext';
import type { RootTabParamList } from '../types/models';

const Tab = createBottomTabNavigator<RootTabParamList>();

function getTabIconName(
  routeName: keyof RootTabParamList,
  focused: boolean
): keyof typeof Ionicons.glyphMap {
  if (routeName === 'Inicio') return focused ? 'compass' : 'compass-outline';
  if (routeName === 'Lugares') return focused ? 'location' : 'location-outline';
  if (routeName === 'Directorio') {
    return focused ? 'restaurant' : 'restaurant-outline';
  }
  if (routeName === 'Perfil / Offline') {
    return focused ? 'settings' : 'settings-outline';
  }
  return 'ellipse-outline';
}

const CustomTabBar = React.memo(function CustomTabBar({
  state,
  descriptors,
  navigation,
  darkMode,
  bottomPad,
}: BottomTabBarProps & { darkMode: boolean; bottomPad: number }) {
  const activeBg = darkMode ? 'rgba(52, 211, 153, 0.16)' : '#E6F4EE';
  const activeColor = darkMode ? '#34D399' : COLORS.primary;
  const inactiveColor = darkMode ? '#9CA3AF' : '#6B7280';

  return (
    <View
      style={[
        styles.tabBarContainer,
        {
          backgroundColor: darkMode ? '#0B1411' : '#FFFFFF',
          borderTopColor: darkMode ? '#1D2D27' : '#E5E7EB',
          paddingBottom: bottomPad,
          shadowOpacity: darkMode ? 0.35 : 0.06,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        const label =
          typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : options.title ?? route.name;
        const color = isFocused ? activeColor : inactiveColor;
        const iconName = getTabIconName(
          route.name as keyof RootTabParamList,
          isFocused
        );

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const onLongPress = () => {
          navigation.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            onPress={onPress}
            onLongPress={onLongPress}
            style={[
              styles.tabPill,
              isFocused && { backgroundColor: activeBg },
            ]}
          >
            <Ionicons name={iconName} size={20} color={color} />
            <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
});

export default function TabNavigator() {
  const insets = useSafeAreaInsets();
  const { darkMode, language } = useSavedPlaces();
  const isEn = language === 'en';
  const bottomPad = Math.max(
    insets.bottom,
    Platform.OS === 'android' ? 16 : 10
  );
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 4 : 0
  );

  return (
    <Tab.Navigator
      detachInactiveScreens
      tabBar={(props) => (
        <CustomTabBar
          {...props}
          darkMode={darkMode}
          bottomPad={bottomPad}
        />
      )}
      screenOptions={{
        lazy: true,
        freezeOnBlur: true,
        headerStatusBarHeight: topInset,
        headerStyle: {
          backgroundColor: COLORS.primary,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTitleStyle: {
          color: '#FFFFFF',
          fontWeight: '800',
          fontSize: 17,
        },
        headerTintColor: '#FFFFFF',
      }}
    >
      <Tab.Screen
        name="Inicio"
        component={HomeScreen}
        options={{
          headerShown: false,
          title: isEn ? 'Home' : 'Inicio',
          tabBarLabel: isEn ? 'Home' : 'Inicio',
        }}
      />
      <Tab.Screen
        name="Lugares"
        component={LugaresScreen}
        options={{
          headerShown: false,
          title: isEn ? 'Places' : 'Lugares',
          tabBarLabel: isEn ? 'Places' : 'Lugares',
        }}
      />
      <Tab.Screen
        name="Directorio"
        component={PortfolioScreen}
        options={{
          headerShown: false,
          title: isEn ? 'Directory' : 'Directorio Cultural',
          tabBarLabel: isEn ? 'Directory' : 'Directorio',
        }}
      />
      <Tab.Screen
        name="Perfil / Offline"
        component={ContactScreen}
        options={{
          headerShown: false,
          title: isEn ? 'Settings' : 'Ajustes',
          tabBarLabel: isEn ? 'Settings' : 'Ajustes',
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 10,
    gap: 6,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowRadius: 8,
  },
  tabPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 4,
    gap: 3,
  },
  tabLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    lineHeight: 14,
  },
});
