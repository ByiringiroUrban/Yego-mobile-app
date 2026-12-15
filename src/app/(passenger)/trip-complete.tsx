import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleCheck, Flag, MapPin, Star } from 'lucide-react-native';
import { colors, palette, radius, spacing } from '@/constants/theme';
import { paymentLabel, VEHICLE_CATEGORY_MAP } from '@/constants/vehicles';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { StarRating } from '@/components/ui/StarRating';
import { TextField } from '@/components/ui/TextField';
import { Screen } from '@/components/ui/Screen';
import { useRideStore } from '@/store/ride/rideStore';
import { driverById } from '@/services/mock/people';
import { elapsedMinutes } from '@/services/mock/rideEngine';
import { formatCurrency, formatDistance, formatDuration } from '@/utils/format';

const QUICK_REVIEWS = ['Great trip', 'Very professional', 'Clean vehicle', 'Safe driving'];

export default function TripCompleteScreen() {
  const insets = useSafeAreaInsets();
  const ride = useRideStore((s) => s.currentRide);
  const rateRide = useRideStore((s) => s.rateRide);
  const clearRide = useRideStore((s) => s.clearRide);

  const [stars, setStars] = useState(5);
  const [review, setReview] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!ride) router.replace('/home');
  }, [ride]);

  if (!ride) return null;

  const driver = ride.driver ?? driverById(ride.driverId);
  const category = VEHICLE_CATEGORY_MAP[ride.categoryId];
  const duration = ride.startedAt ? elapsedMinutes(ride) : ride.durationMin;

  const finish = () => {
    void rateRide(stars, review);
    setSubmitted(true);
    setTimeout(() => {
      clearRide();
      router.replace('/home');
    }, 900);
  };

  return (
    <Screen edges={['top']} scroll background={colors.background}>
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <CircleCheck size={34} color={colors.textOnPrimary} strokeWidth={2} />
        </View>
        <AppText variant="overline" color={palette.emerald200}>
          Trip completed
        </AppText>
        <AppText variant="h1" color={colors.textOnPrimary} align="center">
          You have arrived
        </AppText>
        <AppText variant="body" color={palette.emerald200} align="center" style={styles.heroSubtitle}>
          {ride.destination.name}
        </AppText>
        <AppText variant="display" color={colors.textOnPrimary} style={styles.heroAmount}>
          {formatCurrency(ride.fare.total)}
        </AppText>
        <Badge label={`Paid · ${paymentLabel(ride.paymentMethodId)}`} tone="dark" />
      </View>

      <View style={styles.card}>
        <View style={styles.routeRow}>
          <View style={styles.routeIcon}>
            <MapPin size={15} color={colors.primary} strokeWidth={2.3} />
          </View>
          <View style={styles.flex}>
            <AppText variant="caption" color={colors.textMuted}>
              Pickup
            </AppText>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {ride.pickup.name}
            </AppText>
          </View>
        </View>
        <View style={styles.routeConnector} />
        <View style={styles.routeRow}>
          <View style={[styles.routeIcon, styles.routeIconAlt]}>
            <Flag size={15} color={colors.primaryDeep} strokeWidth={2.3} />
          </View>
          <View style={styles.flex}>
            <AppText variant="caption" color={colors.textMuted}>
              Destination
            </AppText>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {ride.destination.name}
            </AppText>
          </View>
        </View>
      </View>

      <View style={styles.statsRow}>
        <Stat label="Distance" value={formatDistance(ride.distanceKm)} />
        <Stat label="Duration" value={formatDuration(duration)} />
        <Stat label="Category" value={category.name} />
      </View>

      <View style={styles.card}>
        <View style={styles.driverRow}>
          <Avatar initials={driver.initials} color={driver.avatarColor} size={46} />
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{driver.fullName}</AppText>
            <View style={styles.ratingRow}>
              <Star size={12} color={colors.accent} fill={colors.accent} strokeWidth={0} />
              <AppText variant="caption" color={colors.textMuted}>
                {driver.rating.toFixed(2)} · {ride.reference}
              </AppText>
            </View>
          </View>
          <Badge label={driver.vehicle.plate} tone="neutral" size="sm" />
        </View>
      </View>

      <View style={styles.rateCard}>
        <AppText variant="h3" align="center">
          How was your ride?
        </AppText>
        <AppText variant="caption" color={colors.textMuted} align="center">
          Your rating helps keep Genda safe for everyone.
        </AppText>
        <View style={styles.stars}>
          <StarRating value={stars} onChange={setStars} size={34} gap={8} />
        </View>
        <View style={styles.quickRow}>
          {QUICK_REVIEWS.map((quick) => (
            <Pressable
              key={quick}
              onPress={() => setReview(quick)}
              style={[styles.quickChip, review === quick ? styles.quickChipActive : null]}
            >
              <AppText
                variant="caption"
                color={review === quick ? colors.primaryDark : colors.textMuted}
              >
                {quick}
              </AppText>
            </Pressable>
          ))}
        </View>
        <TextField
          placeholder="Add a comment (optional)"
          value={review}
          onChangeText={setReview}
          multiline
          maxLength={180}
          hint={`${review.length}/180`}
        />
      </View>

      <Button
        label={submitted ? 'Thank you!' : 'Submit rating'}
        onPress={finish}
        loading={submitted}
        style={{ marginBottom: Math.max(insets.bottom, spacing.md) }}
      />
      <Pressable
        onPress={() => {
          clearRide();
          router.replace('/home');
        }}
        style={styles.skip}
        hitSlop={8}
      >
        <AppText variant="caption" color={colors.textMuted}>
          Skip for now
        </AppText>
      </Pressable>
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
    gap: 4,
    marginTop: spacing.sm,
  },
  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  heroSubtitle: {
    marginTop: 2,
  },
  heroAmount: {
    fontSize: 32,
    lineHeight: 38,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  routeIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.xs,
    backgroundColor: colors.primaryFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  routeIconAlt: {
    backgroundColor: colors.primarySoft,
  },
  routeConnector: {
    width: 1.5,
    height: 12,
    backgroundColor: colors.border,
    marginLeft: 15,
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
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  rateCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  stars: {
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  quickChip: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  quickChipActive: {
    backgroundColor: colors.primarySoft,
  },
  skip: {
    alignSelf: 'center',
    paddingVertical: spacing.md,
  },
});
