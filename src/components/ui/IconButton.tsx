import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius, shadows } from '@/constants/theme';
import type { IconComponent } from './Button';

interface Props {
  icon: IconComponent;
  onPress?: () => void;
  size?: number;
  iconSize?: number;
  color?: string;
  backgroundColor?: string;
  variant?: 'surface' | 'solid' | 'muted' | 'dark';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel: string;
  badge?: boolean;
  disabled?: boolean;
}

export function IconButton({
  icon: Icon,
  onPress,
  size = 42,
  iconSize,
  color,
  backgroundColor,
  variant = 'surface',
  style,
  accessibilityLabel,
  badge = false,
  disabled,
}: Props) {
  const palette = surfaceFor(variant);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: radius.full,
          backgroundColor: backgroundColor ?? palette.background,
          borderWidth: palette.borderWidth,
          borderColor: palette.border,
        },
        variant === 'surface' ? shadows.card : null,
        pressed ? styles.pressed : null,
        disabled ? styles.disabled : null,
        style,
      ]}
    >
      <Icon size={iconSize ?? Math.round(size * 0.45)} color={color ?? palette.icon} strokeWidth={2.1} />
      {badge ? <View style={styles.badge} /> : null}
    </Pressable>
  );
}

function surfaceFor(variant: NonNullable<Props['variant']>) {
  switch (variant) {
    case 'solid':
      return { background: colors.primary, icon: colors.textOnPrimary, border: 'transparent', borderWidth: 0 };
    case 'muted':
      return { background: colors.surfaceMuted, icon: colors.text, border: 'transparent', borderWidth: 0 };
    case 'dark':
      return { background: colors.primaryDeep, icon: colors.textOnPrimary, border: 'transparent', borderWidth: 0 };
    default:
      return { background: colors.surface, icon: colors.text, border: colors.border, borderWidth: 1 };
  }
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.96 }],
  },
  disabled: {
    opacity: 0.4,
  },
  badge: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.accent,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
});
