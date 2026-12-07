import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bell,
  ChevronRight,
  CircleDot,
  Clock,
  Locate,
  MapPin,
  Search,
  Users,
} from 'lucide-react-native';
import { colors, palette, radius, shadows, spacing } from '@/constants/theme';
import { VEHICLE_CATEGORIES } from '@/constants/vehicles';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { IconButton } from '@/components/ui/IconButton';
import { MapCanvas, type MapMarker } from '@/components/maps/MapCanvas';
import { VehicleGlyph } from '@/components/common/VehicleIcon';
import { useAuthStore } from '@/store/auth/authStore';
import { usePassengerStore, unreadNotificationCount } from '@/store/passenger/passengerStore';
import { useRideStore } from '@/store/ride/rideStore';
import { useDeviceLocation } from '@/hooks/useDeviceLocation';
import { MOCK_DRIVERS } from '@/services/mock/people';
import { distanceKm } from '@/utils/geo';
import { formatCurrency, formatEta } from '@/utils/format';
import { PRICING_CONFIG } from '@/services/pricing';
import type { Place } from '@/types';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function PassengerHome() {
  const insets = useSafeAreaInsets();
  const passenger = useAuthStore((s) => s.passenger);
  const savedPlaces = usePassengerStore((s) => s.savedPlaces);
  const notifications = usePassengerStore((s) => s.notifications);
  const setDraftPickup = usePassengerStore((s) => s.setDraftPickup);
  const setDraftDestination = usePassengerStore((s) => s.setDraftDestination);
  const currentRide = useRideStore((s) => s.currentRide);
  const { location, refresh } = useDeviceLocation();

  const unread = unreadNotificationCount(notifications);

  const pickupPlace: Place = useMemo(
    () => ({
      id: 'place_current',
      name: 'Current location',
      address: location.label,
      area: location.area,
      latitude: location.latitude,
      longitude: location.longitude,
      kind: 'landmark',
    }),
    [location],
  );

  const nearbyDrivers = useMemo(
    () =>
      MOCK_DRIVERS.map((driver) => ({
        driver,
        distance: distanceKm(location, driver.position),
      }))
        .filter((entry) => entry.distance < 7)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 5),
    [location],
  );

  const markers: MapMarker[] = useMemo(
    () => [
      { id: 'user', kind: 'user', position: pickupPlace },
      ...nearbyDrivers.map(({ driver }) => ({
        id: driver.id,
        kind: 'nearby' as const,
        position: driver.position,
        categoryId: driver.vehicle.categoryId,
      })),
    ],
    [nearbyDrivers, pickupPlace],
  );

  const activeRide = currentRide && !['completed', 'cancelled'].includes(currentRide.status) ? currentRide : null;

  const openSearch = (field: 'pickup' | 'destination', categoryId?: string) => {
    router.push({ pathname: '/search', params: { field, categoryId } });
  };

  const useSavedPlace = (place: Place) => {
    setDraftPickup(pickupPlace);
    setDraftDestination(place);
    router.push('/booking');
  };

  return (
    <View style={styles.root}>
      <MapCanvas
        center={pickupPlace}
        zoom={1.12}
        centerOffsetY={-110}
        markers={markers}
        showControls={false}
        interactive={false}
        style={StyleSheet.absoluteFill}
      />

      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable
          onPress={() => router.push('/account')}
          style={styles.profileChip}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
        >
          <Avatar initials={passenger.initials} color={passenger.avatarColor} size={40} ring />
          <View>
            <AppText variant="caption" color={colors.textMuted}>
              {greeting()}
            </AppText>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {passenger.firstName}
            </AppText>
          </View>
        </Pressable>

        <View style={styles.topActions}>
          <IconButton
            icon={Clock}
            accessibilityLabel="Ride history"
            onPress={() => router.push('/activity')}
            size={40}
          />
          <IconButton
            icon={Bell}
            accessibilityLabel="Notifications"
            onPress={() => router.push('/notifications')}
            size={40}
            badge={unread > 0}
          />
        </View>
      </View>

      {activeRide ? (
        <Pressable
          onPress={() => router.push('/driver-assigned')}
          style={styles.rideBanner}
          accessibilityRole="button"
        >
          <View style={styles.rideBannerIcon}>
            <VehicleGlyph categoryId={activeRide.categoryId} size={18} color={colors.textOnPrimary} />
          </View>
          <View style={styles.flex}>
            <AppText variant="bodyStrong" color={colors.textOnPrimary} numberOfLines={1}>
              {activeRide.status === 'searching'
                ? 'Finding your driver…'
                : activeRide.status === 'in_progress'
                  ? 'Trip in progress'
                  : `${activeRide.etaMin} min away`}
            </AppText>
            <AppText variant="caption" color={palette.emerald200} numberOfLines={1}>
              {activeRide.destination.name}
            </AppText>
          </View>
          <ChevronRight size={18} color={palette.emerald200} />
        </Pressable>
      ) : null}

      <View style={styles.bottomArea}>
        <View style={styles.floatingRow}>
          <Pressable
            onPress={async () => {
              const next = await refresh();
              setDraftPickup({
                id: 'place_current',
                name: 'Current location',
                address: next.label,
                area: next.area,
                latitude: next.latitude,
                longitude: next.longitude,
                kind: 'landmark',
              });
            }}
            style={styles.locateButton}
            accessibilityRole="button"
            accessibilityLabel="Use my current location"
          >
            <Locate size={19} color={colors.primary} strokeWidth={2.2} />
          </Pressable>
          <Badge
            label={`${nearbyDrivers.length} nearby`}
            tone="dark"
            icon={Users}
            style={styles.nearbyBadge}
          />
        </View>

        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.md) + 74 }]}>
          <View style={styles.grabber} />
          <AppText variant="h2" style={styles.sheetTitle}>
            Where are you heading?
          </AppText>

          <View style={styles.searchBlock}>
            <Pressable
              onPress={() => openSearch('pickup')}
              style={styles.searchRow}
              accessibilityRole="button"
            >
              <View style={styles.dotPickup} />
              <View style={styles.flex}>
                <AppText variant="caption" color={colors.textMuted}>
                  Pickup
                </AppText>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {pickupPlace.address} · {pickupPlace.area}
                </AppText>
              </View>
              <AppText variant="label" color={colors.primary}>
                Change
              </AppText>
            </Pressable>

            <View style={styles.searchDivider} />

            <Pressable
              onPress={() => openSearch('destination')}
              style={styles.searchRow}
              accessibilityRole="button"
            >
              <View style={styles.dotDestination} />
              <View style={styles.flex}>
                <AppText variant="caption" color={colors.textMuted}>
                  Destination
                </AppText>
                <AppText variant="bodyStrong" color={colors.textFaint}>
                  Where to?
                </AppText>
              </View>
              <Search size={17} color={colors.textFaint} strokeWidth={2.2} />
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.shortcutRow}
          >
            {savedPlaces.slice(0, 3).map((saved) => (
              <Pressable
                key={saved.id}
                onPress={() => useSavedPlace(saved.place)}
                style={styles.shortcut}
                accessibilityRole="button"
              >
                <View style={styles.shortcutIcon}>
                  {saved.id === 'saved_home' ? (
                    <MapPin size={15} color={colors.primary} strokeWidth={2.2} />
                  ) : (
                    <CircleDot size={15} color={colors.primary} strokeWidth={2.2} />
                  )}
                </View>
                <View>
                  <AppText variant="label">{saved.label}</AppText>
                  <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={styles.shortcutArea}>
                    {saved.place.area}
                  </AppText>
                </View>
              </Pressable>
            ))}
          </ScrollView>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryRow}
          >
            {VEHICLE_CATEGORIES.map((category) => (
              <Pressable
                key={category.id}
                onPress={() => openSearch('destination', category.id)}
                style={styles.categoryCard}
                accessibilityRole="button"
              >
                <View style={[styles.categoryIcon, { backgroundColor: `${category.accent}1A` }]}>
                  <VehicleGlyph categoryId={category.id} size={22} color={category.accent} />
                </View>
                <AppText variant="label" numberOfLines={1}>
                  {category.name}
                </AppText>
                <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                  {formatCurrency(PRICING_CONFIG.categories[category.id].minimumFare)}
                </AppText>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.footerHint}>
            <AppText variant="caption" color={colors.textMuted}>
              Avg. pickup {formatEta(Math.max(2, Math.round((nearbyDrivers[0]?.distance ?? 1) * 2.6)))}
            </AppText>
            <View style={styles.liveDot} />
            <AppText variant="caption" color={colors.textMuted}>
              Live in {location.area}
            </AppText>
          </View>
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
  profileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    paddingLeft: 4,
    paddingRight: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.full,
    ...shadows.card,
  },
  topActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  rideBanner: {
    position: 'absolute',
    top: 108,
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primaryDeep,
    padding: spacing.md,
    borderRadius: radius.lg,
    ...shadows.raised,
  },
  rideBannerIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomArea: {
    marginTop: 'auto',
  },
  floatingRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  locateButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  nearbyBadge: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  sheet: {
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
  },
  sheetTitle: {
    marginTop: spacing.xs,
  },
  searchBlock: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  searchDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: spacing.xl + 2,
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
  shortcutRow: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  shortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryFaint,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    maxWidth: 170,
  },
  shortcutIcon: {
    width: 28,
    height: 28,
    borderRadius: radius.xs,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutArea: {
    maxWidth: 100,
  },
  categoryRow: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  categoryCard: {
    width: 108,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 4,
  },
  categoryIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  footerHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: spacing.xs,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
});
