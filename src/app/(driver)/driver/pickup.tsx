import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Flag, MapPin, MessageCircle, Navigation, Phone, Star } from 'lucide-react-native';
import { colors, palette, radius, shadows, spacing } from '@/constants/theme';
import { VEHICLE_CATEGORY_MAP } from '@/constants/vehicles';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { MapCanvas, type MapMarker } from '@/components/maps/MapCanvas';
import { ContactSheet } from '@/components/ride/ContactSheet';
import { useRideStore } from '@/store/ride/rideStore';
import { pickupRoute } from '@/services/mock/rideEngine';
import { bearing } from '@/utils/geo';
import { formatCurrency, formatDistance, formatEta } from '@/utils/format';

export default function DriverPickupScreen() {
  const insets = useSafeAreaInsets();
  const ride = useRideStore((s) => s.currentRide);
  const driverArrived = useRideStore((s) => s.driverArrived);
  const cancelCurrentRide = useRideStore((s) => s.cancelCurrentRide);
  const clearRide = useRideStore((s) => s.clearRide);

  const [contact, setContact] = useState<'call' | 'chat' | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [arriving, setArriving] = useState(false);

  useEffect(() => {
    if (!ride) {
      router.replace('/driver');
      return;
    }
    if (ride.status === 'cancelled') {
      clearRide();
      router.replace('/driver');
    } else if (ride.status === 'in_progress') router.replace('/driver/trip');
    else if (ride.status === 'completed') router.replace('/driver/complete');
  }, [clearRide, ride]);

  if (!ride) return null;

  const category = VEHICLE_CATEGORY_MAP[ride.categoryId];
  const route = pickupRoute(ride);
  const markers: MapMarker[] = [
    {
      id: 'self',
      kind: 'driver',
      position: ride.driverPosition,
      categoryId: ride.categoryId,
      rotation: bearing(ride.driverPosition, ride.pickup),
      label: 'You',
    },
    { id: 'passenger', kind: 'passenger', position: ride.pickup, label: ride.passengerName.split(' ')[0] },
  ];

  return (
    <View style={styles.root}>
      <View style={styles.mapArea}>
        <MapCanvas
          center={ride.pickup}
          fit={[ride.pickup, ride.driverPosition]}
          route={route}
          routeProgress={ride.progress}
          markers={markers}
          interactive={false}
        />

        <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
          <Badge label="Navigate to pickup" tone="dark" icon={Navigation} />
          <Badge label={`${category.name} · ${ride.reference}`} tone="neutral" />
        </View>
      </View>

      <View style={styles.sheet}>
        <View style={styles.grabber} />

        <View style={styles.etaRow}>
          <View>
            <AppText variant="overline" color={colors.textMuted}>
              Arriving at pickup
            </AppText>
            <AppText variant="display" style={styles.eta}>
              {formatEta(ride.etaMin)}
            </AppText>
          </View>
          <View style={styles.etaRight}>
            <AppText variant="caption" color={colors.textMuted}>
              {formatDistance(ride.distanceKm)} trip
            </AppText>
            <AppText variant="h3">{formatCurrency(ride.fare.driverEarnings)}</AppText>
          </View>
        </View>

        <View style={styles.passengerCard}>
          <Avatar initials={ride.passengerInitials} color={colors.primaryLight} size={44} />
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{ride.passengerName}</AppText>
            <View style={styles.rating}>
              <Star size={12} color={colors.accent} fill={colors.accent} strokeWidth={0} />
              <AppText variant="caption" color={colors.textMuted}>
                {ride.passengerRating.toFixed(1)} · passenger
              </AppText>
            </View>
          </View>
          <IconButton
            icon={Phone}
            accessibilityLabel="Call passenger"
            size={36}
            iconSize={15}
            variant="muted"
            backgroundColor={colors.surface}
            color={colors.primaryDark}
            onPress={() => setContact('call')}
          />
          <IconButton
            icon={MessageCircle}
            accessibilityLabel="Chat with passenger"
            size={36}
            iconSize={15}
            variant="muted"
            backgroundColor={colors.surface}
            color={colors.textSoft}
            onPress={() => setContact('chat')}
          />
        </View>

        <View style={styles.routeBox}>
          <View style={styles.routeRow}>
            <MapPin size={15} color={colors.primary} strokeWidth={2.3} />
            <View style={styles.flex}>
              <AppText variant="caption" color={colors.textMuted}>
                Pickup
              </AppText>
              <AppText variant="bodyStrong" numberOfLines={1}>
                {ride.pickup.name}
              </AppText>
              <AppText variant="caption" color={colors.textFaint} numberOfLines={1}>
                {ride.pickup.address}
              </AppText>
            </View>
          </View>
          <View style={styles.routeDivider} />
          <View style={styles.routeRow}>
            <Flag size={15} color={colors.primaryDeep} strokeWidth={2.3} />
            <View style={styles.flex}>
              <AppText variant="caption" color={colors.textMuted}>
                Drop-off
              </AppText>
              <AppText variant="bodyStrong" numberOfLines={1}>
                {ride.destination.name}
              </AppText>
            </View>
          </View>
        </View>

        {error ? <AlertBanner tone="danger" message={error} /> : null}
        <Button
          label={ride.status === 'arrived' ? 'Enter trip code' : 'Arrived at pickup'}
          loading={arriving}
          onPress={async () => {
            if (ride.status === 'arrived') {
              router.replace('/driver/verify');
              return;
            }
            setArriving(true);
            setError(undefined);
            const result = await driverArrived();
            setArriving(false);
            if (result.ok) router.replace('/driver/verify');
            else setError(result.error);
          }}
          style={{ marginBottom: Math.max(insets.bottom, spacing.sm) }}
        />
        <Button
          label="Cancel this trip"
          variant="ghost"
          size="sm"
          onPress={() => {
            void cancelCurrentRide('driver_asked');
            router.replace('/driver');
          }}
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
  routeBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  routeDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: spacing.lg + 2,
  },
});
