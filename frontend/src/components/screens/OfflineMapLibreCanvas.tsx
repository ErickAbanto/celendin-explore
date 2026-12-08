import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import { StyleSheet, View } from 'react-native';
import type { CameraRef, MapRef } from '@maplibre/maplibre-react-native';
import {
  buildFallbackRouteGeoJson,
  buildGuidePointsGeoJson,
  buildPlacesGeoJson,
  buildRouteGeoJson,
  buildStreetsGeoJson,
  getMapLibreModule,
  getMapLibreStyle,
} from '../native/mapLibreOffline';
import type { OfflinePlacePin } from '../native/offlineMapStorage';
import type { OfflineMapStyleId, OfflineStreetWay } from '../types/models';
import { CELENDIN_CENTER, type GeoPoint } from '../utils/offlineMapMath';

export interface OfflineMapLibreCanvasHandle {
  flyToPoint: (point: GeoPoint, zoom?: number) => void;
}

interface Props {
  pins: readonly OfflinePlacePin[];
  selectedPlaceId: string | null;
  originPoint: GeoPoint;
  userLocation: GeoPoint | null;
  routeCoordinates: readonly [number, number][] | null;
  snappedRoutePoint: GeoPoint | null;
  snappedSegmentIndex: number;
  nextTurnPoint: GeoPoint | null;
  streets: readonly OfflineStreetWay[];
  showTrafficDirections: boolean;
  styleId: OfflineMapStyleId;
  navActive: boolean;
  onSelectPlace: (placeId: string) => void;
}

const OfflineMapLibreCanvas = forwardRef<OfflineMapLibreCanvasHandle, Props>(
  function OfflineMapLibreCanvas(
    {
      pins,
      selectedPlaceId,
      originPoint,
      routeCoordinates,
      snappedRoutePoint,
      snappedSegmentIndex,
      nextTurnPoint,
      streets,
      showTrafficDirections,
      styleId,
      navActive,
      onSelectPlace,
    },
    ref
  ) {
    const ml = getMapLibreModule();
    const mapRef = useRef<MapRef | null>(null);
    const cameraRef = useRef<CameraRef | null>(null);

    useImperativeHandle(
      ref,
      () => ({
        flyToPoint: (point: GeoPoint, zoom = 15) => {
          cameraRef.current?.flyTo({
            center: [point.longitude, point.latitude],
            zoom,
            duration: 550,
          });
        },
      }),
      []
    );

    const selectedPin = useMemo(
      () =>
        selectedPlaceId
          ? pins.find((p) => p.id === selectedPlaceId) || null
          : null,
      [pins, selectedPlaceId]
    );

    useEffect(() => {
      if (navActive || !selectedPin || !cameraRef.current) return;
      const pts: [number, number][] =
        routeCoordinates && routeCoordinates.length >= 2
          ? routeCoordinates.map(([lat, lng]) => [lng, lat])
          : [
              [originPoint.longitude, originPoint.latitude],
              [selectedPin.longitude, selectedPin.latitude],
            ];

      let west = Infinity;
      let south = Infinity;
      let east = -Infinity;
      let north = -Infinity;
      for (const [lng, lat] of pts) {
        if (lng < west) west = lng;
        if (lng > east) east = lng;
        if (lat < south) south = lat;
        if (lat > north) north = lat;
      }

      const spanLat = Math.max(0.008, north - south);
      const spanLng = Math.max(0.008, east - west);
      cameraRef.current.fitBounds(
        [
          west - spanLng * 0.12,
          south - spanLat * 0.12,
          east + spanLng * 0.12,
          north + spanLat * 0.12,
        ],
        {
          padding: { top: 90, right: 48, bottom: 160, left: 48 },
          duration: 600,
        }
      );
    }, [
      selectedPin?.id,
      selectedPin?.latitude,
      selectedPin?.longitude,
      originPoint.latitude,
      originPoint.longitude,
      routeCoordinates,
      navActive,
    ]);

    const mapStyle = useMemo(() => getMapLibreStyle(styleId), [styleId]);
    const placesGeoJson = useMemo(
      () => buildPlacesGeoJson(pins, selectedPlaceId),
      [pins, selectedPlaceId]
    );
    const routeGeoJson = useMemo(
      () => buildRouteGeoJson(routeCoordinates, snappedSegmentIndex),
      [routeCoordinates, snappedSegmentIndex]
    );
    const fallbackRouteGeoJson = useMemo(
      () =>
        routeCoordinates && routeCoordinates.length >= 2
          ? { type: 'FeatureCollection' as const, features: [] }
          : buildFallbackRouteGeoJson(originPoint, selectedPin),
      [routeCoordinates, originPoint, selectedPin]
    );
    const guideGeoJson = useMemo(
      () => buildGuidePointsGeoJson(snappedRoutePoint, nextTurnPoint),
      [snappedRoutePoint, nextTurnPoint]
    );
    const streetsGeoJson = useMemo(
      () => buildStreetsGeoJson(streets),
      [streets]
    );

    if (!ml) {
      return <View style={styles.container} />;
    }

    const { Map, Camera, UserLocation, GeoJSONSource, Layer } = ml;
    const trafficVisibility = showTrafficDirections ? 'visible' : 'none';

    return (
      <View style={styles.container}>
        <Map
          ref={mapRef}
          style={styles.map}
          mapStyle={mapStyle as string}
          compass
          attribution
          logo={false}
        >
          <Camera
            ref={cameraRef}
            initialViewState={{
              center: [CELENDIN_CENTER.longitude, CELENDIN_CENTER.latitude],
              zoom: 12.8,
            }}
            trackUserLocation={navActive ? 'course' : undefined}
          />

          <UserLocation animated accuracy heading minDisplacement={3} />

          {/* Sentidos viales de Celendín (subida, bajada, un sentido, en contra, trocha) */}
          <GeoJSONSource id="celendin-streets-src" data={streetsGeoJson.lines}>
            <Layer
              id="celendin-streets-line"
              type="line"
              source="celendin-streets-src"
              layout={{
                visibility: trafficVisibility,
                'line-cap': 'round',
                'line-join': 'round',
              }}
              paint={{
                'line-width': [
                  'match',
                  ['get', 'kind'],
                  'reverse',
                  3.5,
                  'oneway',
                  3.2,
                  2.6,
                ],
                'line-color': [
                  'match',
                  ['get', 'kind'],
                  'reverse',
                  '#EF4444',
                  'oneway',
                  '#38BDF8',
                  'uphill',
                  '#F59E0B',
                  'downhill',
                  '#22D3EE',
                  'track',
                  '#D97706',
                  '#10B981',
                ],
                'line-opacity': 0.85,
              }}
            />
          </GeoJSONSource>

          <GeoJSONSource
            id="celendin-streets-labels-src"
            data={streetsGeoJson.labels}
          >
            <Layer
              id="celendin-streets-labels"
              type="symbol"
              source="celendin-streets-labels-src"
              minzoom={13}
              layout={{
                visibility: trafficVisibility,
                'text-field': ['get', 'label'],
                'text-size': 11,
                'text-allow-overlap': false,
              }}
              paint={{
                'text-color': '#FFFFFF',
                'text-halo-color': '#0F172A',
                'text-halo-width': 1.5,
              }}
            />
          </GeoJSONSource>

          {/* Ruta directa guía mientras carga la ruta vial o sin conexión */}
          <GeoJSONSource
            id="celendin-route-fallback-src"
            data={fallbackRouteGeoJson}
          >
            <Layer
              id="celendin-route-fallback-line"
              type="line"
              source="celendin-route-fallback-src"
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{
                'line-color': '#10B981',
                'line-width': 4,
                'line-dasharray': [2.5, 2],
                'line-opacity': 0.9,
              }}
            />
          </GeoJSONSource>

          {/* Ruta vehicular: tramo recorrido + tramo restante */}
          <GeoJSONSource
            id="celendin-route-traveled-src"
            data={routeGeoJson.traveled}
          >
            <Layer
              id="celendin-route-traveled-line"
              type="line"
              source="celendin-route-traveled-src"
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{
                'line-color': '#64748B',
                'line-width': 4.5,
                'line-opacity': 0.65,
              }}
            />
          </GeoJSONSource>

          <GeoJSONSource
            id="celendin-route-remaining-src"
            data={routeGeoJson.remaining}
          >
            <Layer
              id="celendin-route-remaining-casing"
              type="line"
              source="celendin-route-remaining-src"
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{
                'line-color': '#064E3B',
                'line-width': 8,
                'line-opacity': 0.9,
              }}
            />
            <Layer
              id="celendin-route-remaining-line"
              type="line"
              source="celendin-route-remaining-src"
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{
                'line-color': '#10B981',
                'line-width': 5,
                'line-opacity': 1,
              }}
            />
          </GeoJSONSource>

          {/* Punto guía sobre la calzada y próximo giro */}
          <GeoJSONSource id="celendin-guide-pts-src" data={guideGeoJson}>
            <Layer
              id="celendin-guide-pts-circle"
              type="circle"
              source="celendin-guide-pts-src"
              paint={{
                'circle-radius': ['match', ['get', 'kind'], 'turn', 7, 6],
                'circle-color': [
                  'match',
                  ['get', 'kind'],
                  'turn',
                  '#F59E0B',
                  '#34D399',
                ],
                'circle-stroke-color': '#FFFFFF',
                'circle-stroke-width': 2,
              }}
            />
          </GeoJSONSource>

          {/* Pines de lugares turísticos de Celendín */}
          <GeoJSONSource
            id="celendin-places-src"
            data={placesGeoJson}
            onPress={(event) => {
              const first = event.nativeEvent.features?.[0];
              const pid = first?.properties?.id;
              if (pid) {
                onSelectPlace(String(pid));
              }
            }}
          >
            <Layer
              id="celendin-places-circle"
              type="circle"
              source="celendin-places-src"
              paint={{
                'circle-radius': [
                  'case',
                  ['==', ['get', 'selected'], 1],
                  10,
                  7,
                ],
                'circle-color': [
                  'case',
                  ['==', ['get', 'selected'], 1],
                  '#F59E0B',
                  '#0F766E',
                ],
                'circle-stroke-color': '#FFFFFF',
                'circle-stroke-width': 2.5,
              }}
            />
            <Layer
              id="celendin-places-label"
              type="symbol"
              source="celendin-places-src"
              layout={{
                'text-field': ['get', 'nombre'],
                'text-size': 12,
                'text-offset': [0, 1.4],
                'text-anchor': 'top',
                'text-allow-overlap': false,
              }}
              paint={{
                'text-color': '#FFFFFF',
                'text-halo-color': '#0B1310',
                'text-halo-width': 1.8,
              }}
            />
          </GeoJSONSource>
        </Map>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
});

export default OfflineMapLibreCanvas;
