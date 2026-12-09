import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowRight,
  ChevronDown,
  CreditCard,
  MapPin,
  Timer,
  Users,
} from 'lucide-react-native';
import { colors, palette, radius, shadows, spacing } from '@/constants/theme';
import { PAYMENT_METHOD_MAP, PAYMENT_METHODS, VEHICLE_CATEGORIES } from '@/constants/vehicles';
import type { PaymentMethodId, VehicleCategoryId } from '@/types';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { AppText } from '@/components/ui/AppText';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { MapCanvas } from '@/components/maps/MapCanvas';
import { VehicleOption } from '@/components/booking/VehicleOption';
import { FareSummary } from '@/components/ride/FareSummary';
import { usePassengerStore } from '@/store/passenger/passengerStore';
import { useRideStore } from '@/store/ride/rideStore';
import { estimateFare } from '@/services/pricing';
import { buildRoute, distanceKm, durationForDistance } from '@/utils/geo';
import { formatCurrency, formatDistance, formatDuration } from '@/utils/format';

export default function BookingScreen() {
  const params = useLocalSearchParams<{ categoryId?: string }>();
  const insets = useSafeAreaInsets();

  const draft = usePassengerStore((s) => s.draft);
  const defaultPaymentMethodId = usePassengerStore((s) => s.defaultPaymentMethodId);

  const [categoryId, setCategoryId] = useState<VehicleCategoryId>(
    (params.categoryId as VehicleCategoryId) ?? 'economy',
  );
  const [paymentMethodId, setPaymentMethodId] = useState<PaymentMethodId>(defaultPaymentMethodId);
  const [showFare, setShowFare] = useState(false);
  const [paymentSheet, setPaymentSheet] = useState(false);

  const requestRide = useRideStore((s) => s.requestRide);
  const booking = useRideStore((s) => s.busy);
  const bookingError = useRideStore((s) => s.error);

  const destination = draft.destination;

  useEffect(() => {
    if (!destination) router.replace({ pathname: '/search', params: { field: 'destination' } });
  }, [destination]);

  const distance = useMemo(
    () => (destination ? Math.round(distanceKm(draft.pickup, destination) * 1.28 * 10) / 10 : 0),
    [destination, draft.pickup],
  );
  const duration = useMemo(() => durationForDistance(distance), [distance]);
  const route = useMemo(
    () => (destination ? buildRoute(draft.pickup, destination, 5) : []),
    [destination, draft.pickup],
  );

  const fares = useMemo(
    () =>
      VEHICLE_CATEGORIES.map((category) => ({
        category,
        fare: estimateFare({ categoryId: category.id, distanceKm: distance, durationMin: duration }),
      })),
    [distance, duration],
  );

  const selected = fares.find((entry) => entry.category.id === categoryId) ?? fares[0];
  const payment = PAYMENT_METHOD_MAP[paymentMethodId];

  const confirm = async () => {
    if (!destination) return;
    const ride = await requestRide({ categoryId, paymentMethodId });
    if (ride) router.replace('/finding');
  };

  if (!destination) return <View style={styles.root} />;

  return (
    <View style={styles.root}>
      <View style={styles.mapArea}>
        <MapCanvas
          center={draft.pickup}
          fit={[draft.pickup, destination]}
          route={route}
          markers={[
            { id: 'pickup', kind: 'pickup', position: draft.pickup, label: 'Pickup' },
            { id: 'dest', kind: 'destination', position: destination, label: destination.name },
          ]}
          showControls
          interactive={false}
        />

        <View style={[styles.topRow, { top: insets.top + spacing.sm }]}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityLabel="Back to search"
        >
          <AppText variant="label" color={colors.text}>
            Back
          </AppText>
        </Pressable>
          <View style={styles.tripSummary}>
            <Timer size={14} color={colors.primaryDark} strokeWidth={2.3} />
            <AppText variant="label" color={colors.primaryDark}>
              {formatDistance(distance)} · {formatDuration(duration)}
            </AppText>
          </View>
        </View>
      </View>

      <View style={styles.sheet}>
        <View style={styles.grabber} />
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.sheetScroll}
          contentContainerStyle={styles.sheetContent}
        >
          <View style={styles.routeBlock}>
            <Pressable
              onPress={() => router.push({ pathname: '/search', params: { field: 'pickup' } })}
              style={styles.routeRow}
            >
              <View style={styles.dotPickup} />
              <View style={styles.flex}>
                <AppText variant="caption" color={colors.textMuted}>
                  Pickup
                </AppText>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {draft.pickup.name}
                </AppText>
              </View>
            </Pressable>
            <View style={styles.routeLine} />
            <Pressable
              onPress={() => router.push({ pathname: '/search', params: { field: 'destination' } })}
              style={styles.routeRow}
            >
              <View style={styles.dotDestination} />
              <View style={styles.flex}>
                <AppText variant="caption" color={colors.textMuted}>
                  Destination
                </AppText>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {destination.name}
                </AppText>
              </View>
              <ChevronDown size={16} color={colors.textFaint} strokeWidth={2.2} />
            </Pressable>
          </View>

          <View style={styles.listHeader}>
            <AppText variant="h3">Choose your ride</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Fares include all fees
            </AppText>
          </View>

          <View style={styles.vehicleList}>
            {fares.map((entry) => (
              <VehicleOption
                key={entry.category.id}
                category={entry.category}
                fare={entry.fare.total}
                etaMin={entry.category.pickupEta}
                selected={entry.category.id === categoryId}
                onPress={() => setCategoryId(entry.category.id)}
              />
            ))}
          </View>

          <Pressable onPress={() => setShowFare(!showFare)} style={styles.fareToggle}>
            <AppText variant="label" color={colors.primary}>
              {showFare ? 'Hide fare breakdown' : 'View fare breakdown'}
            </AppText>
            <ChevronDown
              size={15}
              color={colors.primary}
              strokeWidth={2.4}
              style={showFare ? styles.chevronOpen : undefined}
            />
          </Pressable>
          {showFare ? <FareSummary fare={selected.fare} /> : null}

          <Pressable onPress={() => setPaymentSheet(true)} style={styles.paymentRow}>
            <View style={styles.paymentIcon}>
              <CreditCard size={17} color={colors.primaryDark} strokeWidth={2.2} />
            </View>
            <View style={styles.flex}>
              <AppText variant="caption" color={colors.textMuted}>
                Payment method
              </AppText>
              <AppText variant="bodyStrong">{payment.label}</AppText>
            </View>
            <AppText variant="label" color={colors.primary}>
              Change
            </AppText>
          </Pressable>

          <View style={styles.metaRow}>
            <View style={styles.metaChip}>
              <Users size={13} color={colors.textMuted} strokeWidth={2.2} />
              <AppText variant="caption" color={colors.textMuted}>
                {selected.category.capacity} seat{selected.category.capacity > 1 ? 's' : ''}
              </AppText>
            </View>
            <View style={styles.metaChip}>
              <MapPin size={13} color={colors.textMuted} strokeWidth={2.2} />
              <AppText variant="caption" color={colors.textMuted}>
                Arrives in {selected.category.pickupEta} min
              </AppText>
            </View>
          </View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
          {bookingError ? (
            <AlertBanner tone="danger" message={bookingError} style={styles.bookingError} />
          ) : null}
          <Button
            label={`Confirm ${selected.category.name} · ${formatCurrency(selected.fare.total)}`}
            onPress={() => void confirm()}
            icon={ArrowRight}
            iconPosition="right"
            loading={booking}
          />
        </View>
      </View>

      <BottomSheet
        visible={paymentSheet}
        onClose={() => setPaymentSheet(false)}
        title="Payment method"
        subtitle="Choose how you want to pay for this ride"
      >
        <View style={styles.paymentList}>
          {PAYMENT_METHODS.map((method) => {
            const active = method.id === paymentMethodId;
            return (
              <Pressable
                key={method.id}
                onPress={() => {
                  setPaymentMethodId(method.id);
                  setPaymentSheet(false);
                }}
                style={[styles.paymentOption, active ? styles.paymentOptionActive : null]}
              >
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{method.label}</AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {method.description}
                  </AppText>
                </View>
                <View style={[styles.radio, active ? styles.radioActive : null]} />
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>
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
  topRow: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    ...shadows.card,
  },
  tripSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    ...shadows.card,
  },
  mapArea: {
    flex: 1,
  },
  sheet: {
    height: '64%',
    marginTop: -20,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xxxl,
    borderTopRightRadius: radius.xxxl,
    paddingTop: spacing.sm,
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
  sheetContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.lg,
  },
  sheetScroll: {
    flexShrink: 1,
  },
  routeBlock: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  routeLine: {
    position: 'absolute',
    left: 29,
    top: 42,
    bottom: 42,
    width: 1.5,
    backgroundColor: colors.borderStrong,
  },
  dotPickup: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  dotDestination: {
    width: 10,
    height: 10,
    borderRadius: 2,
    backgroundColor: colors.text,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  vehicleList: {
    gap: spacing.sm,
  },
  fareToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: -spacing.xs,
  },
  chevronOpen: {
    transform: [{ rotate: '180deg' }],
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  paymentIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  bookingError: {
    marginBottom: 2,
  },
  paymentList: {
    gap: spacing.sm,
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  paymentOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryFaint,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  radioActive: {
    borderWidth: 5,
    borderColor: colors.primary,
  },
});
