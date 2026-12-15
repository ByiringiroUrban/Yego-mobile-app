import React, { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowRight,
  Bell,
  ChevronRight,
  Clock,
  Power,
  Route,
  ShieldCheck,
  Star,
  TrendingUp,
  Zap,
} from 'lucide-react-native';
import { colors, palette, radius, shadows, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { MapCanvas, type MapMarker } from '@/components/maps/MapCanvas';
import { useAuthStore } from '@/store/auth/authStore';
import { useDriverStore, useTodayEarnings } from '@/store/driver/driverStore';
import { useRideStore } from '@/store/ride/rideStore';
import { usePassengerStore, unreadNotificationCount } from '@/store/passenger/passengerStore';
import { formatCurrency, formatCompactCurrency } from '@/utils/format';

const DEMAND = [
  { area: 'Kimironko → CBD', fare: 4150, eta: '2 min' },
  { area: 'Remera → Airport', fare: 6800, eta: '4 min' },
  { area: 'Nyabugogo → Kicukiro', fare: 5200, eta: '6 min' },
];

export default function DriverDashboard() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const driver = useAuthStore((s) => s.driver);
  const isOnline = useDriverStore((s) => s.isOnline);
  const toggleOnline = useDriverStore((s) => s.toggleOnline);
  const position = useDriverStore((s) => s.position);
  const session = useDriverStore((s) => s.session);
  const today = useTodayEarnings();

  const currentRide = useRideStore((s) => s.currentRide);
  const offer = useRideStore((s) => s.offer);
  const startSimulatedRequest = useRideStore((s) => s.startSimulatedRequest);
  const isDemoRequest = useRideStore((s) => s.isDemoRequest);

  const notifications = usePassengerStore((s) => s.notifications);
  const unread = unreadNotificationCount(notifications);

  const activeRide =
    currentRide && currentRide.driverId === driver.id && !['completed', 'cancelled'].includes(currentRide.status)
      ? currentRide
      : null;

  // Auto-open the request screen when a matching request arrives. Only push
  // from the dashboard itself, so polls cannot stack copies of the screen.
  useEffect(() => {
    if (isOnline && offer && !activeRide && pathname === '/driver') {
      router.push('/driver/request');
    }
  }, [activeRide, isOnline, offer, pathname]);

  const markers: MapMarker[] = useMemo(
    () => [{ id: 'self', kind: 'driver', position, categoryId: driver.vehicle.categoryId, label: 'You' }],
    [driver.vehicle.categoryId, position],
  );

  const handleSimulate = () => {
    const ride = startSimulatedRequest();
    if (ride) router.push('/driver/request');
  };

  return (
    <View style={styles.root}>
      <View style={styles.mapArea}>
        <MapCanvas
          center={position}
          zoom={1.25}
          markers={markers}
          interactive={false}
          showControls={false}
          style={StyleSheet.absoluteFill}
        />

        <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable onPress={() => router.push('/driver/account')} style={styles.profileChip}>
          <Avatar initials={driver.initials} color={driver.avatarColor} size={38} online={isOnline} ring />
          <View>
            <AppText variant="caption" color={colors.textMuted}>
              {isOnline ? 'Online · accepting trips' : 'Offline'}
            </AppText>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {driver.firstName}
            </AppText>
          </View>
        </Pressable>
        <View style={styles.topActions}>
          <IconButton
            icon={ShieldCheck}
            accessibilityLabel="Verification status"
            onPress={() => router.push('/driver/documents')}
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
      </View>

      <View style={styles.sheet}>
        <View style={styles.grabber} />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, spacing.md) + 82 }]}
        >
          <Pressable
            onPress={toggleOnline}
            style={[styles.onlineCard, isOnline ? styles.onlineCardActive : null]}
            accessibilityRole="switch"
            accessibilityState={{ checked: isOnline }}
          >
            <View style={[styles.onlineIcon, isOnline ? styles.onlineIconActive : null]}>
              <Power size={20} color={isOnline ? colors.textOnPrimary : colors.textMuted} strokeWidth={2.2} />
            </View>
            <View style={styles.flex}>
              <AppText variant="h3" color={isOnline ? colors.primaryDark : colors.text}>
                {isOnline ? "You're online" : "You're offline"}
              </AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {isOnline ? 'Tap to stop receiving requests' : 'Go online to start earning'}
              </AppText>
            </View>
            <View style={[styles.switchTrack, isOnline ? styles.switchTrackActive : null]}>
              <View style={[styles.switchThumb, isOnline ? styles.switchThumbActive : null]} />
            </View>
          </Pressable>

          {activeRide ? (
            <Pressable
              onPress={() =>
                router.push(
                  activeRide.status === 'arrived'
                    ? '/driver/verify'
                    : activeRide.status === 'in_progress'
                      ? '/driver/trip'
                      : '/driver/pickup',
                )
              }
              style={styles.activeCard}
            >
              <View style={styles.activeHead}>
                <Badge label="Active trip" tone="dark" size="sm" />
                <ChevronRight size={16} color={palette.emerald200} />
              </View>
              <AppText variant="h3" color={colors.textOnPrimary} numberOfLines={1}>
                {activeRide.passengerName}
              </AppText>
              <AppText variant="caption" color={palette.emerald200} numberOfLines={1}>
                {activeRide.pickup.name} → {activeRide.destination.name}
              </AppText>
              <View style={styles.activeFooter}>
                <AppText variant="bodyStrong" color={colors.textOnPrimary}>
                  {formatCurrency(activeRide.fare.driverEarnings)}
                </AppText>
                <AppText variant="caption" color={palette.emerald200}>
                  {activeRide.status === 'in_progress'
                    ? 'In trip'
                    : activeRide.status === 'arrived'
                      ? 'At pickup'
                      : 'To pickup'}
                </AppText>
              </View>
            </Pressable>
          ) : null}

          <View style={styles.statsGrid}>
            <Card style={styles.statCard}>
              <View style={styles.statHead}>
                <TrendingUp size={15} color={colors.success} strokeWidth={2.3} />
                <AppText variant="caption" color={colors.textMuted}>
                  Today
                </AppText>
              </View>
              <AppText variant="h2">{formatCurrency(today.net)}</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {session.trips > 0 ? `${today.trips} trips · live` : `${today.trips} trips`}
              </AppText>
            </Card>
            <Card style={styles.statCard}>
              <View style={styles.statHead}>
                <Route size={15} color={colors.info} strokeWidth={2.3} />
                <AppText variant="caption" color={colors.textMuted}>
                  Distance
                </AppText>
              </View>
              <AppText variant="h2">{today.distanceKm.toFixed(1)} km</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {today.onlineHours} h online
              </AppText>
            </Card>
          </View>

          <View style={styles.ratingRow}>
            <View style={styles.ratingCard}>
              <Star size={15} color={colors.accent} fill={colors.accent} strokeWidth={0} />
              <AppText variant="bodyStrong">{driver.rating.toFixed(2)}</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                rating
              </AppText>
            </View>
            <View style={styles.ratingCard}>
              <Clock size={15} color={colors.primary} strokeWidth={2.2} />
              <AppText variant="bodyStrong">{driver.totalTrips.toLocaleString()}</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                lifetime trips
              </AppText>
            </View>
            <View style={styles.ratingCard}>
              <Badge label={driver.vehicle.plate} tone="neutral" size="sm" />
              <AppText variant="caption" color={colors.textMuted}>
                {formatCompactCurrency(today.gross)} RWF gross
              </AppText>
            </View>
          </View>

          <View style={styles.sectionHead}>
            <AppText variant="h3">Nearby demand</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Updated live
            </AppText>
          </View>
          <View style={styles.demandList}>
            {DEMAND.map((item) => (
              <View key={item.area} style={styles.demandRow}>
                <View style={styles.demandDot} />
                <AppText variant="body" color={colors.textSoft} style={styles.flex} numberOfLines={1}>
                  {item.area}
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {item.eta}
                </AppText>
                <AppText variant="bodyStrong">{formatCurrency(item.fare)}</AppText>
              </View>
            ))}
          </View>

          <Card style={styles.demoCard} tone="accent">
            <View style={styles.demoHead}>
              <Zap size={16} color={colors.accentDark} strokeWidth={2.3} />
              <AppText variant="label" color={colors.accentDark}>
                Preview control
              </AppText>
            </View>
            <AppText variant="caption" color={colors.textSoft} style={styles.demoText}>
              {isOnline
                ? 'Generate a sample passenger request to walk through accepting, pickup, trip code and completion.'
                : 'Go online first, then generate a sample request to test the full trip flow.'}
            </AppText>
            <Button
              label="Simulate incoming request"
              variant="outline"
              size="sm"
              icon={ArrowRight}
              iconPosition="right"
              onPress={handleSimulate}
              disabled={!isOnline || Boolean(activeRide) || Boolean(currentRide)}
              style={styles.demoButton}
            />
            {isDemoRequest && offer ? (
              <AppText variant="caption" color={colors.textMuted}>
                A demo request is waiting for your response.
              </AppText>
            ) : null}
          </Card>
        </ScrollView>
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
  mapArea: {
    flex: 1,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xxxl,
    borderTopRightRadius: radius.xxxl,
    paddingTop: spacing.sm,
    maxHeight: '64%',
    flexShrink: 1,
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
  },
  onlineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  onlineCardActive: {
    backgroundColor: colors.primaryFaint,
    borderColor: colors.primarySoft,
  },
  onlineIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineIconActive: {
    backgroundColor: colors.primary,
  },
  switchTrack: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.borderStrong,
    padding: 3,
    justifyContent: 'center',
  },
  switchTrackActive: {
    backgroundColor: colors.primary,
  },
  switchThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surface,
  },
  switchThumbActive: {
    alignSelf: 'flex-end',
  },
  activeCard: {
    backgroundColor: colors.primaryDeep,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 2,
  },
  activeHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  activeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    gap: 2,
  },
  statHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  ratingRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  ratingCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    flexWrap: 'wrap',
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  demandList: {
    gap: spacing.xs,
  },
  demandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  demandDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  demoCard: {
    gap: spacing.xs,
  },
  demoHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  demoText: {
    lineHeight: 18,
  },
  demoButton: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
  },
});
