import React from 'react';
import { StyleSheet, Text, TextProps, TextStyle } from 'react-native';
import { colors, typography } from '@/constants/theme';

export type TextVariant = keyof typeof typography;

interface Props extends TextProps {
  variant?: TextVariant;
  color?: string;
  align?: TextStyle['textAlign'];
  /** Tightens or loosens the tracking for display copy. */
  letterSpacing?: number;
  uppercase?: boolean;
  numberOfLines?: number;
}

/**
 * Typography primitive. Every piece of text in the app goes through this
 * component so font family, line height and colour stay consistent.
 */
export function AppText({
  variant = 'body',
  color = colors.text,
  align,
  letterSpacing,
  uppercase,
  style,
  children,
  ...rest
}: Props) {
  return (
    <Text
      {...rest}
      style={[
        styles.base,
        typography[variant],
        { color, textAlign: align },
        letterSpacing !== undefined ? { letterSpacing } : null,
        uppercase ? styles.uppercase : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    includeFontPadding: false,
  },
  uppercase: {
    textTransform: 'uppercase',
  },
});
