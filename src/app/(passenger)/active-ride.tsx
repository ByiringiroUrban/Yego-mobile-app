import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, Flag, Gauge, MapPin, Share2, ShieldPlus, Ticket } from 'lucide-react-native';
import { colors, palette, radius, shadows, spacing } from '@/constants/theme';
import { VEHICLE_CATEGORY_MAP } from '@/constants/vehicles';
import { AppText } from '@/components/ui/AppText';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { ListItem } from '@/components/ui/ListItem';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { MapCanvas, type MapMarker } from '@/components/maps/MapCanvas';
import { DriverCard } from '@/components/ride/DriverCard';
import { ContactSheet } from '@/components/ride/ContactSheet';
import { useRideStore } from '@/store/ride/rideStore';
import { usePassengerStore } from '@/store/passenger/passengerStore';
import { driverById } from '@/services/mock/people';
import { tripRoute } from '@/services/mock/rideEngine';
import { bearing } from '@/utils/geo';
import { formatDistance, formatDuration, formatEta } from '@/utils/format';

export default function ActiveRideScreen() {
  const insets = useSafeAreaInsets();
  const ride = useRideStore((s) => s.currentRide);
  const contactName = usePassengerStore((s) => s.settings.shareTripWithContacts);

  const [contact, setContact] = useState<'call' | 'chat' | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [shared, setShared] = useState(false);
  const [sosSent, setSosSent] = useState(false);

  useEffect(() => {
    if (!ride) {
      router.replace('/home');
      return;
    }
    if (ride.status === 'completed') router.replace('/payment');
    else if (ride.status === 'cancelled') router.replace('/home');
    else if (ride.status === 'searching') router.replace('/finding');
    else if (ride.status === 'arriving' || ride.status === 'arrived') router.replace('/driver-assigned');
  }, [ride]);

  if (!ride) return null;

  const driver = ride.driver ?? driverById(ride.driverId);
  const category = VEHICLE_CATEGORY_MAP[ride.categoryId];
  const route = tripRoute(ride);

  const markers: MapMarker[] = [
    {
      id: 'driver',
      kind: 'driver',
      position: ride.driverPosition,
      categoryId: ride.categoryId,
      rotation: bearing(
        ride.driverPosition,
        ride.destination,
      ),
    },
    { id: 'pickup', kind: 'pickup', position: ride.pickup },
    { id: 'dest', kind: 'destination', position: ride.destination, label: ride.destination.name },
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
        <Pressable onPress={() => router.push('/home')} style={styles.backPill} accessibilityLabel="Back to home">
          <ChevronLeft size={17} color={colors.text} strokeWidth={2.4} />
          <AppText variant="label">Home</AppText>
        </Pressable>
          <View style={styles.livePill}>
            <View style={styles.liveDot} />
            <AppText variant="caption" color={colors.textSoft}>
              {category.name} · {ride.reference}
            </AppText>
          </View>
        </View>
      </View>

      <View style={styles.sheet}>
        <View style={styles.grabber} />

        <View style={styles.etaRow}>
          <View>
            <AppText variant="overline" color={colors.textMuted}>
              Arriving at destination
            </AppText>
            <AppText variant="display" style={styles.eta}>
              {formatEta(ride.etaMin)}
            </AppText>
          </View>
          <View style={styles.etaStats}>
            <View style={styles.stat}>
              <Gauge size={14} color={colors.primary} strokeWidth={2.2} />
              <AppText variant="label">{formatDistance(ride.remainingKm)} left</AppText>
            </View>
            <View style={styles.stat}>
              <MapPin size={14} color={colors.primary} strokeWidth={2.2} />
              <AppText variant="label">{formatDistance(ride.distanceKm)} total</AppText>
            </View>
          </View>
        </View>

        <View style={styles.progressBlock}>
          <ProgressBar progress={ride.progress} height={7} />
          <View style={styles.progressLabels}>
            <AppText variant="caption" color={colors.textMuted}>
              {formatDuration(ride.durationMin)} trip
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {Math.round(ride.progress * 100)}% complete
            </AppText>
          </View>
        </View>

        <View style={styles.routeRow}>
          <View style={styles.routeDots}>
            <View style={styles.dotPickup} />
            <View style={styles.routeLine} />
            <Flag size={12} color={colors.primaryDeep} strokeWidth={2.6} />
          </View>
          <View style={styles.routeText}>
            <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
              From {ride.pickup.name}
            </AppText>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {ride.destination.name}
            </AppText>
            <AppText variant="caption" color={colors.textFaint} numberOfLines={1}>
              {ride.destination.address}
            </AppText>
          </View>
        </View>

        <View style={styles.driverCard}>
          <DriverCard
            driver={driver}
            compact
            onCall={() => setContact('call')}
            onChat={() => setContact('chat')}
          />
        </View>

        <View style={styles.actions}>
          <Button
            label={shared ? 'Trip shared' : 'Share trip'}
            variant={shared ? 'secondary' : 'outline'}
            icon={Share2}
            size="md"
            onPress={() => setShareOpen(true)}
            style={styles.flex}
          />
          <Button
            label="Safety"
            variant="outline"
            icon={ShieldPlus}
            size="md"
            onPress={() => setSafetyOpen(true)}
            style={styles.flex}
          />
          <Button
            label="Code"
            variant="outline"
            icon={Ticket}
            size="md"
            onPress={() => router.push('/driver-assigned')}
            style={styles.flex}
          />
        </View>

        <View style={[styles.footerNote, { marginBottom: Math.max(insets.bottom, spacing.sm) }]}>
          <AppText variant="caption" color={colors.textMuted}>
            {contactName
              ? 'Your live trip can be shared with trusted contacts.'
              : 'Trip sharing is off. Enable it in notification settings.'}
          </AppText>
        </View>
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
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Share your trip"
        subtitle="Send live trip details to someone you trust"
      >
        <View style={styles.shareList}>
          <ListItem
            title="Clarisse M."
            subtitle="Sister · +250 788 ••• 214"
            value={shared ? 'Shared' : ''}
            onPress={() => {
              setShared(true);
              setShareOpen(false);
            }}
          />
          <ListItem
            title="Eric N."
            subtitle="Colleague · +250 733 ••• 908"
            value={shared ? 'Shared' : ''}
            onPress={() => {
              setShared(true);
              setShareOpen(false);
            }}
          />
          <ListItem
            title="Copy trip link"
            subtitle="Simulated link for this preview"
            onPress={() => {
              setShared(true);
              setShareOpen(false);
            }}
          />
        </View>
        <Button label="Done" variant="secondary" onPress={() => setShareOpen(false)} style={styles.shareDone} />
      </BottomSheet>

      <BottomSheet
        visible={safetyOpen}
        onClose={() => setSafetyOpen(false)}
        title="Safety centre"
        subtitle="Help is one tap away during your trip"
      >
        <View style={styles.shareList}>
          <ListItem
            icon={Ticket}
            title="Trip code"
            subtitle={`Share ${ride.tripCode} with your driver only`}
          />
          <ListItem
            icon={ShieldPlus}
            title="Raise an emergency alert"
            subtitle={sosSent ? 'Alert sent to Genda safety team (simulated)' : 'Connects you to the safety team'}
            value={sosSent ? 'Sent' : ''}
            onPress={() => setSosSent(true)}
          />
          <ListItem
            icon={Share2}
            title="Share live location"
            subtitle={shared ? 'Sharing with 1 contact' : 'Send your live position to a contact'}
            onPress={() => {
              setShared(true);
              setSafetyOpen(false);
            }}
          />
        </View>
        <Button label="Close" variant="secondary" onPress={() => setSafetyOpen(false)} style={styles.shareDone} />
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
    gap: 2,
    backgroundColor: colors.surface,
    paddingLeft: spacing.sm,
    paddingRight: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    ...shadows.card,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    ...shadows.card,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  mapArea: {
    flex: 1,
  },
  sheet: {
    height: '58%',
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
  etaStats: {
    alignItems: 'flex-end',
    gap: 5,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  progressBlock: {
    gap: 5,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  routeRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  routeDots: {
    alignItems: 'center',
    paddingTop: 3,
    gap: 2,
  },
  dotPickup: {
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 2.5,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  routeLine: {
    width: 1.5,
    flex: 1,
    minHeight: 14,
    backgroundColor: colors.borderStrong,
  },
  routeText: {
    flex: 1,
    gap: 1,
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
  footerNote: {
    alignItems: 'center',
  },
  shareList: {
    gap: spacing.xs,
  },
  shareDone: {
    marginTop: spacing.md,
  },
});
