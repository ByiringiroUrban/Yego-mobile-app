import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MessageCircle, Phone, Star } from 'lucide-react-native';
import { colors, palette, radius, spacing } from '@/constants/theme';
import type { Driver } from '@/types';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { IconButton } from '@/components/ui/IconButton';

interface Props {
  driver: Driver;
  showActions?: boolean;
  onCall?: () => void;
  onChat?: () => void;
  compact?: boolean;
}

export function DriverCard({ driver, showActions = true, onCall, onChat, compact = false }: Props) {
  return (
    <View style={styles.row}>
      <Avatar initials={driver.initials} color={driver.avatarColor} size={compact ? 42 : 50} />
      <View style={styles.info}>
        <AppText variant="h3" numberOfLines={1}>
          {driver.fullName}
        </AppText>
        <View style={styles.metaRow}>
          <Star size={12} color={colors.accent} fill={colors.accent} strokeWidth={0} />
          <AppText variant="caption" color={colors.textSoft}>
            {driver.rating.toFixed(2)}
          </AppText>
          <AppText variant="caption" color={colors.textFaint}>
            ·
          </AppText>
          <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
            {driver.vehicle.make} {driver.vehicle.model} · {driver.vehicle.color}
          </AppText>
        </View>
        <View style={styles.plateRow}>
          <Badge label={driver.vehicle.plate} tone="neutral" size="sm" />
          <AppText variant="caption" color={colors.textFaint}>
            {driver.totalTrips.toLocaleString()} trips
          </AppText>
        </View>
      </View>
      {showActions ? (
        <View style={styles.actions}>
          <IconButton
            icon={Phone}
            accessibilityLabel="Call driver"
            onPress={onCall}
            size={38}
            iconSize={16}
            backgroundColor={colors.primarySoft}
            color={colors.primaryDark}
            variant="muted"
          />
          <IconButton
            icon={MessageCircle}
            accessibilityLabel="Chat with driver"
            onPress={onChat}
            size={38}
            iconSize={16}
            backgroundColor={colors.surfaceMuted}
            color={colors.textSoft}
            variant="muted"
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  plateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 3,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
