import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { AppText } from './AppText';
import type { IconComponent } from './Button';

interface Props {
  title: string;
  subtitle?: string;
  icon?: IconComponent;
  iconColor?: string;
  iconBackground?: string;
  value?: string;
  onPress?: () => void;
  trailing?: React.ReactNode;
  showChevron?: boolean;
  destructive?: boolean;
  divider?: boolean;
}

export function ListItem({
  title,
  subtitle,
  icon: Icon,
  iconColor = colors.primary,
  iconBackground = colors.primaryFaint,
  value,
  onPress,
  trailing,
  showChevron = Boolean(onPress),
  destructive = false,
  divider = false,
}: Props) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.row,
        divider ? styles.divider : null,
        pressed && onPress ? styles.pressed : null,
      ]}
    >
      {Icon ? (
        <View style={[styles.iconWrap, { backgroundColor: destructive ? colors.dangerSoft : iconBackground }]}>
          <Icon size={18} color={destructive ? colors.danger : iconColor} strokeWidth={2.1} />
        </View>
      ) : null}
      <View style={styles.labels}>
        <AppText variant="bodyStrong" color={destructive ? colors.danger : colors.text} numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color={colors.textMuted} numberOfLines={2} style={styles.subtitle}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText variant="label" color={colors.textMuted} numberOfLines={1} style={styles.value}>
          {value}
        </AppText>
      ) : null}
      {trailing}
      {showChevron ? <ChevronRight size={17} color={colors.textFaint} strokeWidth={2.2} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md + 1,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pressed: {
    opacity: 0.6,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labels: {
    flex: 1,
    gap: 1,
  },
  subtitle: {
    marginTop: 1,
  },
  value: {
    maxWidth: 120,
    textAlign: 'right',
  },
});
