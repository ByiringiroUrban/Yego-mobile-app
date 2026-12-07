import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronRight, Star } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { VEHICLE_CATEGORY_MAP } from '@/constants/vehicles';
import type { Ride, RideStatus } from '@/types';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { VehicleGlyph } from '@/components/common/VehicleIcon';
import { formatClock, formatCurrency, formatDateShort } from '@/utils/format';

const STATUS: Record<RideStatus, { label: string; tone: 'success' | 'danger' | 'info' | 'warning' | 'neutral' }> = {
  searching: { label: 'Searching', tone: 'info' },
  accepted: { label: 'Driver assigned', tone: 'info' },
  arriving: { label: 'On the way', tone: 'warning' },
  arrived: { label: 'Driver arrived', tone: 'warning' },
  in_progress: { label: 'In trip', tone: 'info' },
  completed: { label: 'Completed', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
};

interface Props {
  ride: Ride;
  onPress: () => void;
}

export function RideRow({ ride, onPress }: Props) {
  const category = VEHICLE_CATEGORY_MAP[ride.categoryId];
  const status = STATUS[ride.status];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed ? styles.pressed : null]}
    >
      <View style={[styles.icon, { backgroundColor: `${category.accent}16` }]}>
        <VehicleGlyph categoryId={ride.categoryId} size={20} color={category.accent} />
      </View>

      <View style={styles.body}>
        <View style={styles.topRow}>
          <AppText variant="caption" color={colors.textMuted}>
            {formatDateShort(ride.requestedAt)} · {formatClock(ride.requestedAt)}
          </AppText>
          <Badge label={status.label} tone={status.tone} size="sm" />
        </View>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {ride.destination.name}
        </AppText>
        <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
          from {ride.pickup.name} · {category.name}
        </AppText>
        <View style={styles.bottomRow}>
          <AppText variant="bodyStrong">
            {ride.status === 'cancelled' ? '—' : formatCurrency(ride.fare.total)}
          </AppText>
          {ride.rating ? (
            <View style={styles.rating}>
              <Star size={11} color={colors.accent} fill={colors.accent} strokeWidth={0} />
              <AppText variant="caption" color={colors.textMuted}>
                {ride.rating.stars}.0
              </AppText>
            </View>
          ) : null}
        </View>
      </View>

      <ChevronRight size={17} color={colors.textFaint} strokeWidth={2.2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.9,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  body: {
    flex: 1,
    gap: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 3,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
});
