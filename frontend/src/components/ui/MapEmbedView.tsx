import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { buildMapIframeHtml } from '../utils/maps';
import type { ThemeColors } from '../types/models';

export interface MapEmbedViewProps {
  embedSrc?: string | null;
  colors: ThemeColors;
  height?: number;
}

export default function MapEmbedView({
  embedSrc,
  colors,
  height = 220,
}: MapEmbedViewProps) {
  if (!embedSrc) return null;

  return (
    <View
      style={[
        styles.mapFrameWrap,
        {
          height,
          borderColor: colors.border,
          backgroundColor: colors.cardAlt,
        },
      ]}
    >
      {Platform.OS === 'web' ? (
        <iframe
          src={embedSrc}
          style={{ width: '100%', height: '100%', border: 0 }}
          allowFullScreen
          loading="lazy"
        />
      ) : (
        <WebView
          source={{ html: buildMapIframeHtml(embedSrc) }}
          style={styles.mapWebView}
          javaScriptEnabled
          domStorageEnabled
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  mapFrameWrap: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  mapWebView: {
    flex: 1,
  },
});
