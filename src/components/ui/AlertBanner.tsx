import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { CircleCheck, CircleExclamationPoint, Info } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { AppText } from './AppText';
import type { IconComponent } from './Button';

type Tone = 'info' | 'success' | 'warning' | 'danger';

interface Props {
  title?: string;
  message: string;
  tone?: Tone;
  icon?: IconComponent;
  style?: ViewStyle;
  action?: React.ReactNode;
}

const TONES: Record<Tone, { background: string; accent: string; icon: IconComponent }> = {
  info: { background: colors.infoSoft, accent: colors.info, icon: Info },
  success: { background: colors.successSoft, accent: colors.success, icon: CircleCheck },
  warning: { background: colors.warningSoft, accent: colors.warning, icon: CircleExclamationPoint },
  danger: { background: colors.dangerSoft, accent: colors.danger, icon: CircleExclamationPoint },
};

export function AlertBanner({ title, message, tone = 'info', icon, style, action }: Props) {
  const palette = TONES[tone];
  const Icon = icon ?? palette.icon;
  return (
    <View style={[styles.wrapper, { backgroundColor: palette.background }, style]}>
      <View style={styles.icon}>
        <Icon size={18} color={palette.accent} strokeWidth={2.1} />
      </View>
      <View style={styles.body}>
        {title ? (
          <AppText variant="bodyStrong" color={palette.accent}>
            {title}
          </AppText>
        ) : null}
        <AppText variant="caption" color={colors.textSoft} style={title ? undefined : styles.noTitle}>
          {message}
        </AppText>
        {action}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm + 2,
    padding: spacing.md + 2,
    borderRadius: radius.md,
  },
  icon: {
    marginTop: 1,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  noTitle: {
    color: colors.textSoft,
    fontSize: 12.5,
    lineHeight: 18,
  },
});
