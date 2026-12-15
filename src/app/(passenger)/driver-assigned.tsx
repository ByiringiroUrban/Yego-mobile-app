import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Clock, MapPin, ShieldCheck, Ticket } from 'lucide-react-native';
import { colors, palette, radius, shadows, spacing } from '@/constants/theme';
import { cancellationReasons, VEHICLE_CATEGORY_MAP } from '@/constants/vehicles';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { MapCanvas, type MapMarker } from '@/components/maps/MapCanvas';
import { DriverCard } from '@/components/ride/DriverCard';
import { ContactSheet } from '@/components/ride/ContactSheet';
import { useRideStore } from '@/store/ride/rideStore';
import { driverById } from '@/services/mock/people';
import { pickupRoute } from '@/services/mock/rideEngine';
import { bearing } from '@/utils/geo';
import { formatCurrency, formatDuration, formatEta } from '@/utils/format';
import type { CancellationReason } from '@/types';

export default function DriverAssignedScreen() {
  const insets = useSafeAreaInsets();
  const ride = useRideStore((s) => s.currentRide);
  const cancelCurrentRide = useRideStore((s) => s.cancelCurrentRide);

  const [contact, setContact] = useState<'call' | 'chat' | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState<CancellationReason>('waited_too_long');

  useEffect(() => {
    if (!ride) {
      router.replace('/home');
      return;
    }
    if (ride.status === 'in_progress') router.replace('/active-ride');
    else if (ride.status === 'completed') router.replace('/payment');
    else if (ride.status === 'cancelled') router.replace('/home');
    else if (ride.status === 'searching') router.replace('/finding');
  }, [ride]);

  if (!ride) return null;

  const driver = ride.driver ?? driverById(ride.driverId);
  const category = VEHICLE_CATEGORY_MAP[ride.categoryId];
  const arrived = ride.status === 'arrived';
  const approach = pickupRoute(ride);

  const markers: MapMarker[] = [
    {
      id: 'driver',
      kind: 'driver',
      position: ride.driverPosition,
      categoryId: ride.categoryId,
      rotation: bearing(ride.driverPosition, ride.pickup),
      label: driver.firstName,
    },
    { id: 'pickup', kind: 'pickup', position: ride.pickup, label: 'Pickup' },
  ];

  return (
    <View style={styles.root}>
      <View style={styles.mapArea}>
        <MapCanvas
          center={ride.pickup}
          fit={[ride.pickup, driver.position, ride.destination]}
          routeAlt={approach}
          markers={markers}
          interactive={false}
        />

        <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable onPress={() => router.back()} style={styles.backPill} accessibilityLabel="Go back">
          <ChevronRight size={16} color={colors.text} style={styles.backIcon} strokeWidth={2.4} />
          <AppText variant="label">Back</AppText>
        </Pressable>
          <Badge
            label={arrived ? 'Driver has arrived' : 'Driver on the way'}
            tone={arrived ? 'success' : 'dark'}
            icon={Clock}
          />
        </View>
      </View>

      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <View style={styles.grabber} />
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.sheetScroll}
          contentContainerStyle={styles.content}
        >
          <View style={styles.etaRow}>
            <View>
              <AppText variant="overline" color={colors.textMuted}>
                {arrived ? 'Waiting at pickup' : 'Arriving in'}
              </AppText>
              <AppText variant="display" style={styles.eta}>
                {arrived ? 'Now' : formatEta(ride.etaMin)}
              </AppText>
            </View>
            <View style={styles.etaRight}>
              <AppText variant="caption" color={colors.textMuted}>
                {category.name} · {ride.reference}
              </AppText>
              <AppText variant="h3">{formatCurrency(ride.fare.total)}</AppText>
            </View>
          </View>

          {arrived ? (
            <View style={styles.codeCard}>
              <View style={styles.codeHead}>
                <Ticket size={16} color={colors.primaryDark} strokeWidth={2.2} />
                <AppText variant="label" color={colors.primaryDark}>
                  Share this trip code with your driver
                </AppText>
              </View>
              <View style={styles.codeRow}>
                {ride.tripCode.split('').map((digit, index) => (
                  <View key={`${digit}-${index}`} style={styles.codeBox}>
                    <AppText variant="h2">{digit}</AppText>
                  </View>
                ))}
              </View>
              <AppText variant="caption" color={colors.textMuted}>
                Your driver enters this code to start the trip. It keeps you safe.
              </AppText>
            </View>
          ) : (
            <View style={styles.infoRow}>
              <View style={styles.infoChip}>
                <MapPin size={13} color={colors.textMuted} strokeWidth={2.2} />
                <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                  {ride.pickup.name}
                </AppText>
              </View>
              <View style={styles.infoChip}>
                <Clock size={13} color={colors.textMuted} strokeWidth={2.2} />
                <AppText variant="caption" color={colors.textMuted}>
                  {formatDuration(ride.durationMin)} trip
                </AppText>
              </View>
            </View>
          )}

          <View style={styles.driverCard}>
            <DriverCard
              driver={driver}
              onCall={() => setContact('call')}
              onChat={() => setContact('chat')}
            />
          </View>

          <View style={styles.actions}>
            <Button
              label="Message driver"
              variant="secondary"
              onPress={() => setContact('chat')}
              style={styles.flex}
            />
            <Button
              label="Cancel ride"
              variant="outline"
              onPress={() => setCancelOpen(true)}
              style={styles.flex}
            />
          </View>

          <View style={styles.safety}>
            <ShieldCheck size={15} color={colors.textMuted} strokeWidth={2.2} />
            <AppText variant="caption" color={colors.textMuted} style={styles.flex}>
              {arrived
                ? 'Ask your driver to enter your code when you are seated.'
                : 'Your trip is protected. Share it with someone you trust from the trip screen.'}
            </AppText>
          </View>
        </ScrollView>
      </View>

      <ContactSheet
        visible={contact !== null}
        mode={contact ?? 'call'}
        name={driver.fullName}
        initials={driver.initials}
        color={driver.avatarColor}
        onClose={() => setContact(null)}
      />

      <BottomSheet
        visible={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel this ride?"
        subtitle={arrived ? 'Your driver is already at the pickup point.' : 'Your driver is on the way.'}
      >
        <View style={styles.reasonList}>
          {cancellationReasons.map((option) => {
            const active = option.id === reason;
            return (
              <Pressable
                key={option.id}
                onPress={() => setReason(option.id)}
                style={[styles.reasonOption, active ? styles.reasonActive : null]}
              >
                <AppText variant="bodyStrong" color={active ? colors.primaryDark : colors.text}>
                  {option.label}
                </AppText>
                <View style={[styles.radio, active ? styles.radioActive : null]} />
              </Pressable>
            );
          })}
        </View>
        <Button
          label="Cancel ride"
          variant="danger"
          onPress={() => {
            void cancelCurrentRide(reason);
            setCancelOpen(false);
            router.replace('/home');
          }}
          style={styles.cancelConfirm}
        />
        <Button label="Keep ride" variant="ghost" onPress={() => setCancelOpen(false)} />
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
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingLeft: spacing.sm,
    paddingRight: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    ...shadows.card,
  },
  backIcon: {
    transform: [{ rotate: '180deg' }],
  },
  mapArea: {
    flex: 1,
  },
  sheet: {
    height: '58%',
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
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.sm,
  },
  sheetScroll: {
    flexShrink: 1,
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
    gap: 2,
  },
  infoRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.full,
    maxWidth: 200,
  },
  codeCard: {
    backgroundColor: colors.primaryFaint,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  codeHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  codeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  codeBox: {
    width: 46,
    height: 52,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  driverCard: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  safety: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 2,
  },
  reasonList: {
    gap: spacing.sm,
  },
  reasonOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  reasonActive: {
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
  cancelConfirm: {
    marginTop: spacing.lg,
  },
});
