import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleCheck, Gauge, Star } from 'lucide-react-native';
import { colors, palette, radius, spacing } from '@/constants/theme';
import { PAYMENT_METHOD_MAP } from '@/constants/vehicles';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FareSummary } from '@/components/ride/FareSummary';
import { Screen } from '@/components/ui/Screen';
import { useRideStore } from '@/store/ride/rideStore';
import { useAuthStore } from '@/store/auth/authStore';
import { elapsedMinutes } from '@/services/mock/rideEngine';
import { formatCurrency, formatDistance, formatDuration } from '@/utils/format';

export default function DriverCompleteScreen() {
  const insets = useSafeAreaInsets();
  const ride = useRideStore((s) => s.currentRide);
  const clearRide = useRideStore((s) => s.clearRide);
  const driver = useAuthStore((s) => s.driver);

  useEffect(() => {
    if (!ride) router.replace('/driver');
  }, [ride]);

  if (!ride) return null;

  const payment = PAYMENT_METHOD_MAP[ride.paymentMethodId];
  const duration = ride.startedAt ? elapsedMinutes(ride) : ride.durationMin;

  const finish = () => {
    clearRide();
    router.replace('/driver');
  };

  return (
    <Screen edges={['top']} scroll>
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <CircleCheck size={32} color={colors.textOnPrimary} strokeWidth={2} />
        </View>
        <AppText variant="overline" color={palette.emerald200}>
          Trip completed
        </AppText>
        <AppText variant="h1" color={colors.textOnPrimary} align="center">
          {ride.passengerName.split(' ')[0]} arrived safely
        </AppText>
        <AppText variant="display" color={colors.textOnPrimary} style={styles.amount}>
          {formatCurrency(ride.fare.driverEarnings)}
        </AppText>
        <AppText variant="caption" color={palette.emerald200}>
          your earnings from this trip
        </AppText>
      </View>

      <View style={styles.statsRow}>
        <Stat label="Trip fare" value={formatCurrency(ride.fare.total)} />
        <Stat label="Distance" value={formatDistance(ride.distanceKm)} />
        <Stat label="Duration" value={formatDuration(duration)} />
      </View>

      <Card style={styles.card}>
        <View style={styles.row}>
          <Avatar initials={ride.passengerInitials} color={colors.primaryLight} size={42} />
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{ride.passengerName}</AppText>
            <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
              {ride.pickup.name} → {ride.destination.name}
            </AppText>
          </View>
          <Badge label={payment.label} tone="neutral" size="sm" />
        </View>
      </Card>

      <Card style={styles.card}>
        <AppText variant="h3" style={styles.cardTitle}>
          Earnings breakdown
        </AppText>
        <FareSummary fare={ride.fare} showEarnings totalLabel="Trip fare" />
      </Card>

      <Card style={styles.card} tone="muted">
        <View style={styles.row}>
          <Star size={15} color={colors.accent} fill={colors.accent} strokeWidth={0} />
          <AppText variant="bodyStrong">{driver.rating.toFixed(2)}</AppText>
          <AppText variant="caption" color={colors.textMuted} style={styles.flex}>
            lifetime rating
          </AppText>
          <Gauge size={15} color={colors.primary} strokeWidth={2.2} />
          <AppText variant="caption" color={colors.textMuted}>
            {driver.totalTrips.toLocaleString()} trips
          </AppText>
        </View>
      </Card>

      <Button
        label="Back to dashboard"
        onPress={finish}
        style={{ marginTop: spacing.lg, marginBottom: Math.max(insets.bottom, spacing.md) }}
      />
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="caption" color={colors.textMuted}>
        {label}
      </AppText>
      <AppText variant="bodyStrong">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  hero: {
    backgroundColor: colors.primaryDeep,
    borderRadius: radius.xxl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: 3,
    marginTop: spacing.sm,
  },
  heroIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  amount: {
    fontSize: 32,
    lineHeight: 38,
    marginTop: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 2,
    alignItems: 'center',
  },
  card: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  cardTitle: {
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
