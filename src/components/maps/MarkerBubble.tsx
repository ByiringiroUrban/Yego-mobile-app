import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Flag, MapPin, Package } from 'lucide-react-native';
import { colors, radius, shadows } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import type { VehicleCategoryId } from '@/types';
import { categoryIcon } from '@/components/common/VehicleIcon';

export type MarkerKind = 'user' | 'pickup' | 'destination' | 'driver' | 'nearby' | 'passenger';

export interface MarkerData {
  id: string;
  kind: MarkerKind;
  label?: string;
  categoryId?: VehicleCategoryId;
  rotation?: number;
  onPress?: () => void;
}

interface Props {
  marker: MarkerData;
  left: number;
  top: number;
}

/** Smallest marker footprint, used to centre the bubble on its coordinate. */
const SIZE: Record<MarkerKind, number> = {
  user: 22,
  pickup: 30,
  destination: 30,
  driver: 40,
  nearby: 28,
  passenger: 32,
};

export function MarkerBubble({ marker, left, top }: Props) {
  const size = SIZE[marker.kind];
  const style = { left: left - size / 2, top: top - size / 2 };

  if (marker.kind === 'user') {
    return <UserPulse left={left} top={top} size={size} />;
  }

  const content = (() => {
    switch (marker.kind) {
      case 'pickup':
        return (
          <View style={[styles.bubble, styles.pickup, { width: size, height: size }]}>
            <MapPin size={14} color={colors.primary} strokeWidth={2.6} />
          </View>
        );
      case 'destination':
        return (
          <View style={[styles.bubble, styles.destination, { width: size, height: size }]}>
            <Flag size={13} color={colors.textOnPrimary} strokeWidth={2.6} />
          </View>
        );
      case 'driver': {
        const Icon = categoryIcon(marker.categoryId ?? 'economy');
        return (
          <View
            style={[
              styles.bubble,
              styles.driver,
              { width: size, height: size },
              marker.rotation ? { transform: [{ rotate: `${marker.rotation}deg` }] } : null,
            ]}
          >
            <Icon size={19} color={colors.textOnPrimary} strokeWidth={2.1} />
          </View>
        );
      }
      case 'passenger':
        return (
          <View style={[styles.bubble, styles.passenger, { width: size, height: size }]}>
            <Package size={14} color={colors.primaryDeep} strokeWidth={2.3} />
          </View>
        );
      case 'nearby': {
        const Icon = categoryIcon(marker.categoryId ?? 'economy');
        return (
          <View style={[styles.nearby, { width: size, height: size }]}>
            <Icon size={14} color={colors.primaryDark} strokeWidth={2.2} />
          </View>
        );
      }
      default:
        return null;
    }
  })();

  const body = (
    <View style={[styles.wrap, style]} pointerEvents={marker.onPress ? 'auto' : 'none'}>
      {content}
      {marker.label ? (
        <View style={styles.labelBubble}>
          <AppText variant="caption" color={colors.text} numberOfLines={1} style={styles.labelText}>
            {marker.label}
          </AppText>
        </View>
      ) : null}
    </View>
  );

  if (!marker.onPress) return body;

  return (
    <Pressable onPress={marker.onPress} style={[styles.wrap, style]} accessibilityLabel={marker.label ?? 'Map marker'}>
      {content}
      {marker.label ? (
        <View style={styles.labelBubble}>
          <AppText variant="caption" color={colors.text} numberOfLines={1} style={styles.labelText}>
            {marker.label}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

function UserPulse({ left, top, size }: { left: number; top: number; size: number }) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 2200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={[styles.wrap, { left: left - 40, top: top - 40, width: 80, height: 80 }]} pointerEvents="none">
      <Animated.View
        style={[
          styles.pulseRing,
          {
            opacity: pulse.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.45, 0.12, 0] }),
            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }],
          },
        ]}
      />
      <View style={styles.userOuter}>
        <View style={styles.userInner} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    alignItems: 'center',
  },
  bubble: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    ...shadows.card,
  },
  pickup: {
    backgroundColor: colors.surface,
    borderWidth: 2.5,
    borderColor: colors.primary,
  },
  destination: {
    backgroundColor: colors.primaryDeep,
    borderWidth: 2.5,
    borderColor: colors.surface,
  },
  driver: {
    backgroundColor: colors.primary,
    borderWidth: 2.5,
    borderColor: colors.surface,
  },
  passenger: {
    backgroundColor: colors.accent,
    borderWidth: 2.5,
    borderColor: colors.surface,
  },
  nearby: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  labelBubble: {
    marginTop: 3,
    backgroundColor: colors.surface,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.xs,
    maxWidth: 140,
    ...shadows.card,
  },
  labelText: {
    fontSize: 9.5,
    letterSpacing: 0,
  },
  pulseRing: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primaryLight,
  },
  userOuter: {
    position: 'absolute',
    left: 29,
    top: 29,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  userInner: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.primary,
  },
});
