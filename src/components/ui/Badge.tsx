import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { AppText } from './AppText';
import type { IconComponent } from './Button';

type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'accent' | 'dark';

interface Props {
  label: string;
  tone?: Tone;
  icon?: IconComponent;
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

const toneStyles: Record<Tone, { background: string; text: string }> = {
  neutral: { background: colors.surfaceMuted, text: colors.textMuted },
  primary: { background: colors.primarySoft, text: colors.primaryDark },
  success: { background: colors.successSoft, text: colors.success },
  warning: { background: colors.warningSoft, text: colors.warning },
  danger: { background: colors.dangerSoft, text: colors.danger },
  info: { background: colors.infoSoft, text: colors.info },
  accent: { background: colors.accentSoft, text: colors.accentDark },
  dark: { background: colors.primaryDeep, text: colors.textOnPrimary },
};

export function Badge({ label, tone = 'neutral', icon: Icon, size = 'md', style }: Props) {
  const palette = toneStyles[tone];
  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: palette.background,
          paddingVertical: size === 'sm' ? 3 : 5,
          paddingHorizontal: size === 'sm' ? 7 : 10,
        },
        style,
      ]}
    >
      {Icon ? <Icon size={size === 'sm' ? 11 : 13} color={palette.text} strokeWidth={2.4} /> : null}
      <AppText
        variant={size === 'sm' ? 'caption' : 'label'}
        style={{ color: palette.text }}
        numberOfLines={1}
      >
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 1,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
});
