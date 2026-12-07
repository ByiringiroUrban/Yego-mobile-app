import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  PanResponder,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Locate, Minus, Plus } from 'lucide-react-native';
import { colors, palette, radius, shadows } from '@/constants/theme';
import type { LatLng, VehicleCategoryId } from '@/types';
import { AppText } from '@/components/ui/AppText';
import { buildCity } from './city';
import { MarkerBubble, type MarkerKind } from './MarkerBubble';

export interface MapMarker {
  id: string;
  position: LatLng;
  kind: MarkerKind;
  label?: string;
  categoryId?: VehicleCategoryId;
  /** Heading in degrees, used to rotate vehicle markers. */
  rotation?: number;
  onPress?: () => void;
}

interface Props {
  /** Map centre when `fit` is not provided. */
  center: LatLng;
  /** Points to frame automatically (route, pickup, destination...). */
  fit?: LatLng[];
  zoom?: number;
  route?: LatLng[];
  /** Secondary route drawn in a lighter tone (e.g. the pickup leg). */
  routeAlt?: LatLng[];
  /** 0..1 portion of `route` already travelled. */
  routeProgress?: number;
  markers?: MapMarker[];
  style?: StyleProp<ViewStyle>;
  interactive?: boolean;
  showControls?: boolean;
  showLabels?: boolean;
  /** Slight dark scrim, used under sheets. */
  dim?: boolean;
  /**
   * Shifts the framed centre vertically in pixels so markers stay visible when
   * a bottom sheet covers part of the map (negative moves content up).
   */
  centerOffsetY?: number;
  rounded?: boolean;
  onMapPress?: () => void;
  borderRadius?: number;
}

const DEFAULT_SPAN = 0.088;
const MIN_ZOOM = 0.7;
const MAX_ZOOM = 2.6;

export function MapCanvas({
  center,
  fit,
  zoom = 1,
  route,
  routeAlt,
  routeProgress,
  markers = [],
  style,
  interactive = true,
  showControls = false,
  showLabels = true,
  dim = false,
  centerOffsetY = 0,
  onMapPress,
  borderRadius = 0,
}: Props) {
  const [layout, setLayout] = useState({ width: 0, height: 0 });
  const [zoomLevel, setZoomLevel] = useState(zoom);
  const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const panValue = useRef({ x: 0, y: 0 });

  useEffect(() => {
    setZoomLevel(zoom);
  }, [zoom]);

  const city = useMemo(() => buildCity(), []);

  const frame = useMemo(() => {
    const width = layout.width || 360;
    const height = layout.height || 320;
    const points = fit && fit.length > 1 ? fit : [center];
    const lats = points.map((p) => p.latitude);
    const lngs = points.map((p) => p.longitude);
    const spanLat = Math.max(Math.max(...lats) - Math.min(...lats), 0.012);
    const spanLng = Math.max(Math.max(...lngs) - Math.min(...lngs), 0.012);
    const centerLat = (Math.max(...lats) + Math.min(...lats)) / 2;
    const centerLng = (Math.max(...lngs) + Math.min(...lngs)) / 2;

    const baseScale = fit && fit.length > 1
      ? Math.min((width * 0.82) / spanLng, (height * 0.74) / spanLat)
      : Math.min((width * 1.02) / DEFAULT_SPAN, (height * 1.02) / DEFAULT_SPAN);

    const scale = baseScale * zoomLevel;

    return {
      scale,
      centerLat: fit && fit.length > 1 ? centerLat : center.latitude,
      centerLng: fit && fit.length > 1 ? centerLng : center.longitude,
      width,
      height,
    };
  }, [center.latitude, center.longitude, fit, layout.height, layout.width, zoomLevel]);

  const project = useMemo(() => {
    return (point: LatLng): { x: number; y: number } => ({
      x: frame.width / 2 + (point.longitude - frame.centerLng) * frame.scale,
      y: frame.height / 2 + centerOffsetY - (point.latitude - frame.centerLat) * frame.scale,
    });
  }, [centerOffsetY, frame]);

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_evt, gesture) =>
        interactive && Math.abs(gesture.dx) + Math.abs(gesture.dy) > 6,
      onPanResponderGrant: () => {
        pan.setOffset(panValue.current);
        pan.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: (_evt, gesture) => {
        panValue.current = {
          x: panValue.current.x + gesture.dx,
          y: panValue.current.y + gesture.dy,
        };
        pan.flattenOffset();
      },
      onPanResponderTerminate: () => {
        pan.flattenOffset();
      },
    }),
  ).current;

  const resetView = () => {
    panValue.current = { x: 0, y: 0 };
    Animated.timing(pan, { toValue: { x: 0, y: 0 }, duration: 220, useNativeDriver: false }).start();
    setZoomLevel(1);
  };

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setLayout({ width, height });
  };

  const routePath = useMemo(() => (route ? pathFromPoints(route, project) : null), [project, route]);
  const travelledPath = useMemo(
    () => (route && routeProgress !== undefined ? pathFromPoints(partialPoints(route, routeProgress), project) : null),
    [project, route, routeProgress],
  );
  const altPath = useMemo(() => (routeAlt ? pathFromPoints(routeAlt, project) : null), [project, routeAlt]);

  return (
    <View
      style={[styles.root, { borderRadius }, style]}
      onLayout={onLayout}
      {...(interactive ? responder.panHandlers : {})}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ translateX: pan.x }, { translateY: pan.y }] },
        ]}
        pointerEvents="none"
      >
        <Svg width={frame.width} height={frame.height}>
          <Rect x={0} y={0} width={frame.width} height={frame.height} fill={palette.mapBase} />

          {city.areas.map((area) => {
            const topLeft = project({ latitude: area.maxLat, longitude: area.minLng });
            const bottomRight = project({ latitude: area.minLat, longitude: area.maxLng });
            const fill =
              area.kind === 'park'
                ? palette.mapPark
                : area.kind === 'water'
                  ? palette.mapWater
                  : area.kind === 'blockAlt'
                    ? palette.mapBlockAlt
                    : palette.mapBlock;
            return (
              <Rect
                key={area.key}
                x={topLeft.x}
                y={topLeft.y}
                width={Math.max(1, bottomRight.x - topLeft.x)}
                height={Math.max(1, bottomRight.y - topLeft.y)}
                rx={area.rx ?? 1.4}
                fill={fill}
              />
            );
          })}

          {city.roads.map((road) => {
            const d = pathFromPoints(road.points, project);
            const casing =
              road.kind === 'arterial' ? 12 : road.kind === 'ring' ? 10 : road.kind === 'primary' ? 8 : 5.5;
            return (
              <React.Fragment key={road.key}>
                <Path d={d} stroke={palette.mapRoadEdge} strokeWidth={casing} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <Path d={d} stroke={palette.mapRoad} strokeWidth={casing - 1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </React.Fragment>
            );
          })}

          {altPath ? (
            <Path
              d={altPath}
              stroke={colors.primaryLight}
              strokeWidth={4.5}
              strokeDasharray="7 6"
              strokeLinecap="round"
              fill="none"
              opacity={0.85}
            />
          ) : null}

          {routePath ? (
            <>
              <Path d={routePath} stroke={colors.surface} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.95} />
              <Path d={routePath} stroke={colors.primarySoft} strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              {travelledPath ? (
                <Path d={travelledPath} stroke={colors.primary} strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              ) : (
                <Path d={routePath} stroke={colors.primary} strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.92} />
              )}
            </>
          ) : null}

          {route && route.length > 1 ? (
            <>
              <Circle cx={project(route[0]).x} cy={project(route[0]).y} r={4} fill={colors.surface} stroke={colors.primary} strokeWidth={2.5} />
              <Circle
                cx={project(route[route.length - 1]).x}
                cy={project(route[route.length - 1]).y}
                r={4}
                fill={colors.primaryDeep}
                stroke={colors.surface}
                strokeWidth={2.5}
              />
            </>
          ) : null}
        </Svg>

        {showLabels
          ? city.labels.map((label) => {
              const point = project(label.position);
              return (
                <View
                  key={label.key}
                  style={[styles.labelWrap, { left: point.x - 70, top: point.y - 7 }]}
                >
                  <AppText
                    variant="overline"
                    color={label.emphasis ? palette.inkMuted : palette.mapLabel}
                    style={styles.label}
                    numberOfLines={1}
                  >
                    {label.text}
                  </AppText>
                </View>
              );
            })
          : null}

        {markers.map((marker) => {
          const point = project(marker.position);
          return (
            <MarkerBubble
              key={marker.id}
              marker={marker}
              left={point.x}
              top={point.y}
            />
          );
        })}
      </Animated.View>

      {dim ? <View style={[StyleSheet.absoluteFill, styles.dim]} pointerEvents="none" /> : null}

      {onMapPress ? (
        <Pressable style={StyleSheet.absoluteFill} onPress={onMapPress} accessibilityLabel="Map" />
      ) : null}

      {showControls ? (
        <View style={styles.controls} pointerEvents="box-none">
          <View style={styles.controlGroup}>
            <Pressable
              accessibilityLabel="Zoom in"
              onPress={() => setZoomLevel((level) => Math.min(MAX_ZOOM, Number((level + 0.35).toFixed(2))))}
              style={({ pressed }) => [styles.controlButton, styles.controlTop, pressed ? styles.pressed : null]}
            >
              <Plus size={17} color={colors.text} strokeWidth={2.4} />
            </Pressable>
            <Pressable
              accessibilityLabel="Zoom out"
              onPress={() => setZoomLevel((level) => Math.max(MIN_ZOOM, Number((level - 0.35).toFixed(2))))}
              style={({ pressed }) => [styles.controlButton, pressed ? styles.pressed : null]}
            >
              <Minus size={17} color={colors.text} strokeWidth={2.4} />
            </Pressable>
          </View>
          <Pressable
            accessibilityLabel="Recenter map"
            onPress={resetView}
            style={({ pressed }) => [styles.controlButton, pressed ? styles.pressed : null]}
          >
            <Locate size={17} color={colors.primary} strokeWidth={2.3} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function pathFromPoints(points: LatLng[], project: (p: LatLng) => { x: number; y: number }): string {
  return points
    .map((point, index) => {
      const projected = project(point);
      return `${index === 0 ? 'M' : 'L'} ${projected.x.toFixed(1)} ${projected.y.toFixed(1)}`;
    })
    .join(' ');
}

function partialPoints(points: LatLng[], fraction: number): LatLng[] {
  const clamped = Math.max(0, Math.min(1, fraction));
  const count = Math.max(2, Math.ceil(points.length * clamped));
  return points.slice(0, count);
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: palette.mapBase,
  },
  labelWrap: {
    position: 'absolute',
    width: 140,
    alignItems: 'center',
  },
  label: {
    textTransform: 'uppercase',
    fontSize: 9,
    letterSpacing: 0.9,
  },
  dim: {
    backgroundColor: colors.scrim,
  },
  controls: {
    position: 'absolute',
    right: 14,
    bottom: 18,
    gap: 10,
    alignItems: 'flex-end',
  },
  controlGroup: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    ...shadows.card,
    overflow: 'hidden',
  },
  controlTop: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  controlButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  pressed: {
    backgroundColor: colors.surfaceMuted,
  },
});
