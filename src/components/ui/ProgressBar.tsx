import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius } from '@/constants/theme';

interface Props {
  progress: number;
  height?: number;
  color?: string;
  trackColor?: string;
  style?: ViewStyle;
  /** Animate width changes; disable for instant updates. */
  animated?: boolean;
}

export function ProgressBar({
  progress,
  height = 8,
  color = colors.primary,
  trackColor = colors.surfaceMuted,
  style,
  animated = true,
}: Props) {
  const value = useRef(new Animated.Value(progress)).current;
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));

  useEffect(() => {
    if (!animated) {
      value.setValue(clamped);
      return;
    }
    Animated.timing(value, {
      toValue: clamped,
      duration: 320,
      useNativeDriver: false,
    }).start();
  }, [clamped, animated, value]);

  return (
    <View style={[styles.track, { height, borderRadius: height / 2, backgroundColor: trackColor }, style]}>
      <Animated.View
        style={[
          styles.fill,
          {
            width: value.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
            borderRadius: height / 2,
            backgroundColor: color,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    overflow: 'hidden',
    width: '100%',
  },
  fill: {
    height: '100%',
  },
});
