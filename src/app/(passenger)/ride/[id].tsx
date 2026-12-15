import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CircleCheck, Clock, Flag, MapPin, Receipt, RotateCcw, Star } from 'lucide-react-native';
import { colors, palette, radius, spacing } from '@/constants/theme';
import { PAYMENT_METHOD_MAP, VEHICLE_CATEGORY_MAP } from '@/constants/vehicles';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { MapCanvas } from '@/components/maps/MapCanvas';
import { FareSummary } from '@/components/ride/FareSummary';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StarRating } from '@/components/ui/StarRating';
import { useRideStore } from '@/store/ride/rideStore';
import { usePassengerStore } from '@/store/passenger/passengerStore';
import { driverById } from '@/services/mock/people';
import { buildRoute } from '@/utils/geo';
import { formatCurrency, formatDate, formatClock, formatDistance, formatDuration } from '@/utils/format';

export default function RideDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const history = useRideStore((s) => s.history);
  const currentRide = useRideStore((s) => s.currentRide);
  const setDraftPickup = usePassengerStore((s) => s.setDraftPickup);
  const setDraftDestination = usePassengerStore((s) => s.setDraftDestination);

  const ride = useMemo(
    () => history.find((entry) => entry.id === id) ?? (currentRide?.id === id ? currentRide : null),
    [currentRide, history, id],
  );

  if (!ride) {
    return (
      <Screen edges={['top']} padded>
        <ScreenHeader title="Trip details" />
        <EmptyState
          icon={Receipt}
          title="Trip not found"
          message="This trip is no longer available in your history."
          actionLabel="Back to trips"
          onAction={() => router.replace('/activity')}
        />
      </Screen>
    );
  }

  const driver = ride.driver ?? driverById(ride.driverId);
  const category = VEHICLE_CATEGORY_MAP[ride.categoryId];
  const payment = PAYMENT_METHOD_MAP[ride.paymentMethodId];
  const route = buildRoute(ride.pickup, ride.destination, 7);
  const cancelled = ride.status === 'cancelled';

  const rebook = () => {
    setDraftPickup(ride.pickup);
    setDraftDestination(ride.destination);
    router.push('/booking');
  };

  return (
    <Screen edges={['top']} scroll>
      <ScreenHeader title="Trip details" subtitle={ride.reference} />

      <View style={styles.mapWrap}>
        <MapCanvas
          center={ride.pickup}
          fit={[ride.pickup, ride.destination]}
          route={cancelled ? undefined : route}
          routeProgress={cancelled ? undefined : 1}
          markers={[
            { id: 'p', kind: 'pickup', position: ride.pickup },
            { id: 'd', kind: 'destination', position: ride.destination },
          ]}
          interactive={false}
          showLabels={false}
          borderRadius={radius.xl}
        />
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View style={[styles.statusIcon, cancelled ? styles.statusCancelled : null]}>
            {cancelled ? (
              <Clock size={18} color={colors.danger} strokeWidth={2.2} />
            ) : (
              <CircleCheck size={18} color={colors.success} strokeWidth={2.2} />
            )}
          </View>
          <View style={styles.flex}>
            <AppText variant="h3">{cancelled ? 'Ride cancelled' : 'Trip completed'}</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {formatDate(ride.requestedAt)} · {formatClock(ride.requestedAt)}
            </AppText>
          </View>
          <AppText variant="h3">{cancelled ? '—' : formatCurrency(ride.fare.total)}</AppText>
        </View>

        <View style={styles.routeBox}>
          <View style={styles.routeRow}>
            <MapPin size={14} color={colors.primary} strokeWidth={2.3} />
            <AppText variant="body" color={colors.textSoft} numberOfLines={1} style={styles.flex}>
              {ride.pickup.name}
            </AppText>
          </View>
          <View style={styles.routeRow}>
            <Flag size={14} color={colors.primaryDeep} strokeWidth={2.3} />
            <AppText variant="body" color={colors.textSoft} numberOfLines={1} style={styles.flex}>
              {ride.destination.name}
            </AppText>
          </View>
        </View>

        <View style={styles.metaGrid}>
          <Meta label="Distance" value={formatDistance(ride.distanceKm)} />
          <Meta label="Duration" value={formatDuration(ride.durationMin)} />
          <Meta label="Category" value={category.name} />
          <Meta label="Payment" value={payment.label} />
        </View>
      </View>

      <View style={styles.driverCard}>
        <Avatar initials={driver.initials} color={driver.avatarColor} size={44} />
        <View style={styles.flex}>
          <AppText variant="bodyStrong">{driver.fullName}</AppText>
          <AppText variant="caption" color={colors.textMuted}>
            {driver.vehicle.make} {driver.vehicle.model} · {driver.vehicle.plate}
          </AppText>
        </View>
        <Badge
          label={cancelled ? 'Cancelled' : 'Completed'}
          tone={cancelled ? 'danger' : 'success'}
          size="sm"
        />
      </View>

      {ride.rating ? (
        <View style={styles.ratingCard}>
          <AppText variant="label" color={colors.textMuted}>
            Your rating
          </AppText>
          <StarRating value={ride.rating.stars} size={16} />
          {ride.rating.review ? (
            <AppText variant="body" color={colors.textSoft} style={styles.review}>
              “{ride.rating.review}”
            </AppText>
          ) : null}
        </View>
      ) : !cancelled ? (
        <View style={styles.ratingCard}>
          <View style={styles.rateHeader}>
            <Star size={14} color={colors.accent} strokeWidth={2.2} />
            <AppText variant="label" color={colors.textMuted}>
              No rating yet
            </AppText>
          </View>
          <AppText variant="caption" color={colors.textMuted}>
            Rate your driver from the trip summary right after the ride.
          </AppText>
        </View>
      ) : null}

      {!cancelled ? (
        <View style={styles.fareCard}>
          <AppText variant="h3" style={styles.fareTitle}>
            Receipt
          </AppText>
          <FareSummary fare={ride.fare} totalLabel="Paid" />
        </View>
      ) : (
        <View style={styles.fareCard}>
          <AppText variant="h3">Cancellation</AppText>
          <AppText variant="body" color={colors.textMuted} style={styles.cancelText}>
            This ride was cancelled before it started, so no fare was charged.
          </AppText>
        </View>
      )}

      <Button
        label="Book this trip again"
        icon={RotateCcw}
        variant="secondary"
        onPress={rebook}
        style={styles.rebook}
      />
      <Button
        label="Get help with this trip"
        variant="ghost"
        onPress={() => router.push('/support')}
      />
    </Screen>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.meta}>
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
  mapWrap: {
    height: 180,
    borderRadius: radius.xl,
    overflow: 'hidden',
    marginTop: spacing.sm,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginTop: spacing.md,
    gap: spacing.md,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  statusIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCancelled: {
    backgroundColor: colors.dangerSoft,
  },
  routeBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  meta: {
    minWidth: '40%',
    gap: 1,
  },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  ratingCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  rateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  review: {
    fontStyle: 'italic',
    color: palette.inkSoft,
  },
  fareCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginTop: spacing.md,
  },
  fareTitle: {
    marginBottom: spacing.md,
  },
  cancelText: {
    marginTop: spacing.sm,
  },
  rebook: {
    marginTop: spacing.xl,
  },
});
