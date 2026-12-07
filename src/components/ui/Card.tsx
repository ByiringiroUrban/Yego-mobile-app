import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius, shadows, spacing } from '@/constants/theme';

interface Props {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  padding?: number;
  tone?: 'surface' | 'muted' | 'primary' | 'dark' | 'accent';
  elevated?: boolean;
  bordered?: boolean;
  accessibilityLabel?: string;
}

export function Card({
  children,
  onPress,
  style,
  padding = spacing.lg,
  tone = 'surface',
  elevated = true,
  bordered = false,
  accessibilityLabel,
}: Props) {
  const toneStyle = tones[tone];

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [
          styles.base,
          { padding },
          toneStyle,
          elevated ? shadows.card : null,
          bordered ? styles.bordered : null,
          pressed ? styles.pressed : null,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View
      style={[
        styles.base,
        { padding },
        toneStyle,
        elevated ? shadows.card : null,
        bordered ? styles.bordered : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const tones = {
  surface: { backgroundColor: colors.surface },
  muted: { backgroundColor: colors.surfaceMuted },
  primary: { backgroundColor: colors.primaryFaint },
  dark: { backgroundColor: colors.primaryDeep },
  accent: { backgroundColor: colors.accentSoft },
} as const;

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.xl,
  },
  bordered: {
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.94,
    transform: [{ scale: 0.995 }],
  },
});
