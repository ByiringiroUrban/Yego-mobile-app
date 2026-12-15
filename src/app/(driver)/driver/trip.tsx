import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gauge, MapPin, MessageCircle, Phone, Square, Star } from 'lucide-react-native';
import { colors, palette, radius, shadows, spacing } from '@/constants/theme';
import { PAYMENT_METHOD_MAP } from '@/constants/vehicles';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { MapCanvas, type MapMarker } from '@/components/maps/MapCanvas';
import { ContactSheet } from '@/components/ride/ContactSheet';
import { useRideStore } from '@/store/ride/rideStore';
import { tripRoute } from '@/services/mock/rideEngine';
import { bearing } from '@/utils/geo';
import { formatCurrency, formatDistance, formatDuration, formatEta } from '@/utils/format';

export default function DriverTripScreen() {
  const insets = useSafeAreaInsets();
  const ride = useRideStore((s) => s.currentRide);
  const endTrip = useRideStore((s) => s.endTrip);
  const clearRide = useRideStore((s) => s.clearRide);
  const [contact, setContact] = useState<'call' | 'chat' | null>(null);

  useEffect(() => {
    if (!ride) {
      router.replace('/driver');
      return;
    }
    if (ride.status === 'cancelled') {
      clearRide();
      router.replace('/driver');
    } else if (ride.status === 'completed') router.replace('/driver/complete');
  }, [clearRide, ride]);

  if (!ride) return null;

  const route = tripRoute(ride);
  const payment = PAYMENT_METHOD_MAP[ride.paymentMethodId];
  const markers: MapMarker[] = [
    {
      id: 'self',
      kind: 'driver',
      position: ride.driverPosition,
      categoryId: ride.categoryId,
      rotation: bearing(ride.driverPosition, ride.destination),
      label: 'You',
    },
    { id: 'dest', kind: 'destination', position: ride.destination },
  ];

  return (
    <View style={styles.root}>
      <View style={styles.mapArea}>
        <MapCanvas
          center={ride.pickup}
          fit={[ride.pickup, ride.destination]}
          route={route}
          routeProgress={ride.progress}
          markers={markers}
          interactive={false}
        />

        <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
          <Badge label="Trip in progress" tone="dark" icon={Gauge} />
          <Badge label={ride.reference} tone="neutral" />
        </View>
      </View>

      <View style={styles.sheet}>
        <View style={styles.grabber} />

        <View style={styles.etaRow}>
          <View>
            <AppText variant="overline" color={colors.textMuted}>
              ETA to destination
            </AppText>
            <AppText variant="display" style={styles.eta}>
              {formatEta(ride.etaMin)}
            </AppText>
          </View>
          <View style={styles.etaRight}>
            <AppText variant="caption" color={colors.textMuted}>
              {formatDistance(ride.remainingKm)} remaining
            </AppText>
            <AppText variant="h3">{formatCurrency(ride.fare.driverEarnings)}</AppText>
          </View>
        </View>

        <ProgressBar progress={ride.progress} height={7} />
        <View style={styles.progressLabels}>
          <AppText variant="caption" color={colors.textMuted}>
            {formatDuration(ride.durationMin)} estimated
          </AppText>
          <AppText variant="caption" color={colors.textMuted}>
            {Math.round(ride.progress * 100)}% · {payment.label}
          </AppText>
        </View>

        <View style={styles.passengerCard}>
          <Avatar initials={ride.passengerInitials} color={colors.primaryLight} size={42} />
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{ride.passengerName}</AppText>
            <View style={styles.rating}>
              <Star size={12} color={colors.accent} fill={colors.accent} strokeWidth={0} />
              <AppText variant="caption" color={colors.textMuted}>
                {ride.passengerRating.toFixed(1)}
              </AppText>
            </View>
          </View>
          <IconButton
            icon={Phone}
            accessibilityLabel="Call passenger"
            size={34}
            iconSize={14}
            variant="muted"
            backgroundColor={colors.surface}
            color={colors.primaryDark}
            onPress={() => setContact('call')}
          />
          <IconButton
            icon={MessageCircle}
            accessibilityLabel="Chat with passenger"
            size={34}
            iconSize={14}
            variant="muted"
            backgroundColor={colors.surface}
            color={colors.textSoft}
            onPress={() => setContact('chat')}
          />
        </View>

        <View style={styles.destinationRow}>
          <MapPin size={15} color={colors.primaryDeep} strokeWidth={2.3} />
          <View style={styles.flex}>
            <AppText variant="caption" color={colors.textMuted}>
              Drop-off
            </AppText>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {ride.destination.name}
            </AppText>
            <AppText variant="caption" color={colors.textFaint} numberOfLines={1}>
              {ride.destination.address}
            </AppText>
          </View>
        </View>

        <Button
          label="End trip"
          icon={Square}
          onPress={() => void endTrip()}
          style={{ marginBottom: Math.max(insets.bottom, spacing.sm) }}
        />
      </View>

      <ContactSheet
        visible={contact !== null}
        mode={contact ?? 'call'}
        name={ride.passengerName}
        initials={ride.passengerInitials}
        color={colors.primaryLight}
        onClose={() => setContact(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.mapBase,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  mapArea: {
    flex: 1,
  },
  sheet: {
    height: '62%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xxxl,
    borderTopRightRadius: radius.xxxl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
    ...shadows.sheet,
  },
  grabber: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing.xs,
  },
  etaRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  eta: {
    fontSize: 30,
    lineHeight: 36,
  },
  etaRight: {
    alignItems: 'flex-end',
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -spacing.sm,
  },
  passengerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  destinationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
});
