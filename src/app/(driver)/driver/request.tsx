import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Check, Flag, MapPin, Navigation, Star, Timer, X } from 'lucide-react-native';
import { colors, palette, radius, shadows, spacing } from '@/constants/theme';
import { SIM } from '@/constants/config';
import { VEHICLE_CATEGORY_MAP } from '@/constants/vehicles';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { MapCanvas } from '@/components/maps/MapCanvas';
import { useRideStore } from '@/store/ride/rideStore';
import { useCountdown } from '@/hooks/useCountdown';
import { formatCurrency, formatDistance, formatDuration } from '@/utils/format';

const RADIUS = 27;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function DriverRequestScreen() {
  const insets = useSafeAreaInsets();
  const ride = useRideStore((s) => s.currentRide);
  const offer = useRideStore((s) => s.offer);
  const acceptOffer = useRideStore((s) => s.acceptOffer);
  const declineOffer = useRideStore((s) => s.declineOffer);
  const [expired, setExpired] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [acceptError, setAcceptError] = useState<string | undefined>();

  const remaining = useCountdown(offer?.expiresAt ?? null, () => setExpired(true));

  useEffect(() => {
    // Accepting clears `offer` before this screen navigates to pickup, so a bare
    // `!offer` check would race the accept handler and bounce the driver back to
    // the dashboard. Only leave when there is nothing left to act on.
    if (!offer && (!ride || ride.status === 'searching')) router.replace('/driver');
  }, [offer, ride]);

  useEffect(() => {
    if (!expired) return;
    declineOffer();
    router.replace('/driver');
  }, [declineOffer, expired]);

  if (!offer) return null;

  const category = VEHICLE_CATEGORY_MAP[offer.categoryId];
  const progress = Math.max(0, Math.min(1, remaining / SIM.offerWindowSec));

  return (
    <View style={styles.root}>
      <View style={styles.mapArea}>
        <MapCanvas
          center={offer.pickup}
          fit={[offer.pickup, offer.destination]}
          routeAlt={[offer.pickup, offer.destination]}
          markers={[
            { id: 'p', kind: 'passenger', position: offer.pickup, label: offer.passengerName.split(' ')[0] },
            { id: 'd', kind: 'destination', position: offer.destination },
          ]}
          interactive={false}
        />
      </View>

      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <View style={styles.grabber} />

        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.sheetScroll}
          contentContainerStyle={styles.content}
        >
          <View style={styles.headerRow}>
            <View style={styles.flex}>
              <Badge label="New ride request" tone="primary" size="sm" />
              <AppText variant="h2" style={styles.title}>
                {category.name} trip
              </AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {formatDistance(offer.distanceToPickupKm)} to pickup · {formatDistance(offer.distanceKm)} trip
              </AppText>
            </View>

            <View style={styles.ring}>
              <Svg width={64} height={64}>
                <Circle cx={32} cy={32} r={RADIUS} stroke={colors.surfaceMuted} strokeWidth={5} fill="none" />
                <Circle
                  cx={32}
                  cy={32}
                  r={RADIUS}
                  stroke={remaining <= 8 ? colors.danger : colors.accent}
                  strokeWidth={5}
                  fill="none"
                  strokeDasharray={`${CIRCUMFERENCE}`}
                  strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
                  strokeLinecap="round"
                  transform="rotate(-90 32 32)"
                />
              </Svg>
              <View style={styles.ringLabel}>
                <AppText variant="h3" color={remaining <= 8 ? colors.danger : colors.text}>
                  {remaining}
                </AppText>
              </View>
            </View>
          </View>

          <View style={styles.passengerCard}>
            <Avatar initials={offer.passengerInitials} color={colors.primary} size={44} />
            <View style={styles.flex}>
              <AppText variant="bodyStrong">{offer.passengerName}</AppText>
              <View style={styles.rating}>
                <Star size={12} color={colors.accent} fill={colors.accent} strokeWidth={0} />
                <AppText variant="caption" color={colors.textMuted}>
                  {offer.passengerRating.toFixed(1)} · verified rider
                </AppText>
              </View>
            </View>
            <AppText variant="h3" color={colors.primaryDark}>
              {formatCurrency(offer.fare)}
            </AppText>
          </View>

          <View style={styles.routeBox}>
            <View style={styles.routeRow}>
              <MapPin size={15} color={colors.primary} strokeWidth={2.3} />
              <View style={styles.flex}>
                <AppText variant="caption" color={colors.textMuted}>
                  Pickup
                </AppText>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {offer.pickup.name}
                </AppText>
              </View>
              <Badge label={`${offer.etaToPickupMin} min`} tone="neutral" size="sm" icon={Navigation} />
            </View>
            <View style={styles.routeDivider} />
            <View style={styles.routeRow}>
              <Flag size={15} color={colors.primaryDeep} strokeWidth={2.3} />
              <View style={styles.flex}>
                <AppText variant="caption" color={colors.textMuted}>
                  Drop-off
                </AppText>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {offer.destination.name}
                </AppText>
              </View>
              <Badge label={formatDuration(offer.durationMin)} tone="neutral" size="sm" icon={Timer} />
            </View>
          </View>

          <View style={styles.earningsRow}>
            <View>
              <AppText variant="caption" color={colors.textMuted}>
                You earn
              </AppText>
              <AppText variant="h2">{formatCurrency(offer.fare)}</AppText>
            </View>
            {ride ? (
              <View style={styles.earningsMeta}>
                <AppText variant="caption" color={colors.textMuted}>
                  Trip fare {formatCurrency(ride.fare.total)}
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  Commission {formatCurrency(ride.fare.commission)}
                </AppText>
              </View>
            ) : null}
          </View>

          {remaining <= 0 ? <Badge label="Offer expired" tone="danger" /> : null}
          {acceptError ? <AlertBanner tone="danger" message={acceptError} /> : null}
        </ScrollView>

        <View style={styles.actions}>
          <Button
            label="Reject"
            variant="outline"
            icon={X}
            onPress={() => {
              declineOffer();
              router.replace('/driver');
            }}
            style={styles.flex}
          />
          <Button
            label="Accept trip"
            icon={Check}
            loading={accepting}
            disabled={remaining <= 0}
            onPress={async () => {
              setAccepting(true);
              const result = await acceptOffer();
              setAccepting(false);
              if (!result.ok) {
                setAcceptError(result.error ?? 'Another driver took this ride.');
                return;
              }
              router.replace('/driver/pickup');
            }}
            style={styles.accept}
          />
        </View>
      </View>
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
  mapArea: {
    flex: 1,
  },
  sheet: {
    height: '56%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xxxl,
    borderTopRightRadius: radius.xxxl,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    ...shadows.sheet,
  },
  grabber: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing.md,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  sheetScroll: {
    flexShrink: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  title: {
    marginTop: spacing.xs,
  },
  ring: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringLabel: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passengerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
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
  earningsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  earningsMeta: {
    alignItems: 'flex-end',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  accept: {
    flex: 1.6,
  },
});
