import React, { useEffect, useMemo } from 'react';
import { Platform, StatusBar } from 'react-native';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  type Theme,
} from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { enableFreeze, enableScreens } from 'react-native-screens';
import TabNavigator from './src/components/navigation/TabNavigator';
import WelcomeScreen from './src/components/screens/WelcomeScreen';
import AdminPanelModal from './src/components/screens/AdminPanelModal';
import OfflineMapModal from './src/components/screens/OfflineMapModal';
import {
  SavedPlacesProvider,
  useSavedPlaces,
} from './src/components/store/SavedPlacesContext';
import { ensureAndroidNotificationChannel } from './src/components/native/platformPermissions';
import { getColors } from './src/components/styles/theme';

enableScreens(true);
enableFreeze(true);

function AppContent() {
  const { showWelcome, setShowWelcome, darkMode, adminVisible, offlineMapVisible } =
    useSavedPlaces();
  const C = getColors(darkMode);
  const baseTheme = darkMode ? DarkTheme : DefaultTheme;

  useEffect(() => {
    void ensureAndroidNotificationChannel();
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const styleId = 'celendin-clean-web-styles';
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
          *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
          * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
          *:focus, *:focus-visible { outline: none !important; }
        `;
        document.head.appendChild(style);
      }
    }
  }, []);

  const navTheme: Theme = useMemo(
    () => ({
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        background: C.background,
        card: C.card,
        text: C.textMain,
        border: C.border,
        primary: C.primary,
      },
    }),
    [baseTheme, C.background, C.card, C.textMain, C.border, C.primary]
  );

  return (
    <>
      <StatusBar barStyle="light-content" />
      {showWelcome ? (
        <WelcomeScreen onStart={() => setShowWelcome(false)} />
      ) : (
        <NavigationContainer theme={navTheme}>
          <TabNavigator />
          {adminVisible ? <AdminPanelModal /> : null}
          {offlineMapVisible ? <OfflineMapModal /> : null}
        </NavigationContainer>
      )}
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SavedPlacesProvider>
        <AppContent />
      </SavedPlacesProvider>
    </SafeAreaProvider>
  );
}
