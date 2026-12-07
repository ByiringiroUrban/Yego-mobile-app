import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { AppText } from './AppText';
import { Button, type IconComponent } from './Button';

interface Props {
  icon: IconComponent;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
  tone?: 'neutral' | 'danger';
}

export function EmptyState({ icon: Icon, title, message, actionLabel, onAction, style, tone = 'neutral' }: Props) {
  const accent = tone === 'danger' ? colors.dangerSoft : colors.primaryFaint;
  const iconColor = tone === 'danger' ? colors.danger : colors.primary;
  return (
    <View style={[styles.wrapper, style]}>
      <View style={[styles.iconWrap, { backgroundColor: accent }]}>
        <Icon size={26} color={iconColor} strokeWidth={1.9} />
      </View>
      <AppText variant="h3" align="center">
        {title}
      </AppText>
      {message ? (
        <AppText variant="body" color={colors.textMuted} align="center" style={styles.message}>
          {message}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} size="md" fullWidth={false} style={styles.action} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  message: {
    maxWidth: 280,
  },
  action: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.xxl,
  },
});
