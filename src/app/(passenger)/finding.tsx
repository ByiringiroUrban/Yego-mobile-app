import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CarFront, ShieldCheck, X } from 'lucide-react-native';
import { colors, palette, radius, shadows, spacing } from '@/constants/theme';
import { VEHICLE_CATEGORY_MAP, cancellationReasons } from '@/constants/vehicles';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { useRideStore } from '@/store/ride/rideStore';
import { useAuthStore } from '@/store/auth/authStore';
import { useDriverStore } from '@/store/driver/driverStore';
import { MOCK_DRIVERS } from '@/services/mock/people';
import { formatCurrency } from '@/utils/format';
import type { CancellationReason } from '@/types';

export default function FindingDriverScreen() {
  const insets = useSafeAreaInsets();
  const ride = useRideStore((s) => s.currentRide);
  const cancelCurrentRide = useRideStore((s) => s.cancelCurrentRide);
  const selectRole = useAuthStore((s) => s.selectRole);
  const driverOnline = useDriverStore((s) => s.isOnline);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState<CancellationReason>('waited_too_long');

  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 2400,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  useEffect(() => {
    if (!ride) {
      router.replace('/home');
      return;
    }
    if (ride.status !== 'searching') {
      router.replace('/driver-assigned');
    }
  }, [ride]);

  const nearby = MOCK_DRIVERS.filter((d) => d.vehicle.categoryId === ride?.categoryId).slice(0, 3);
  const fallbackNearby = nearby.length > 0 ? nearby : MOCK_DRIVERS.slice(0, 3);

  if (!ride) return null;

  const category = VEHICLE_CATEGORY_MAP[ride.categoryId];

  return (
    <Screen edges={['top', 'bottom']} padded={false} background={colors.primaryDeep}>
      <View style={styles.body}>
        <View style={styles.topRow}>
          <Pressable
            onPress={() => setCancelOpen(true)}
            style={styles.closeButton}
            accessibilityLabel="Cancel ride request"
          >
            <X size={18} color={colors.textOnPrimary} strokeWidth={2.4} />
          </Pressable>
          <View style={styles.livePill}>
            <View style={styles.liveDot} />
            <AppText variant="caption" color={palette.emerald200}>
              Live matching
            </AppText>
          </View>
        </View>

        <View style={styles.radar}>
          {[0, 0.33, 0.66].map((delay) => (
            <Animated.View
              key={delay}
              style={[
                styles.ring,
                {
                  opacity: pulse.interpolate({
                    inputRange: [0, 0.6, 1],
                    outputRange: [0.55, 0.15, 0],
                  }),
                  transform: [
                    {
                      scale: pulse.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.35 + delay * 0.25, 1],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}
          <View style={styles.radarCore}>
            <CarFront size={30} color={colors.textOnPrimary} strokeWidth={1.9} />
          </View>
        </View>

        <View style={styles.copy}>
          <AppText variant="h1" color={colors.textOnPrimary} align="center">
            Finding your {category.name.toLowerCase()}
          </AppText>
          <AppText variant="body" color={palette.emerald200} align="center" style={styles.subtitle}>
            Looking for a verified driver near {ride.pickup.area}. This usually takes a few seconds.
          </AppText>
        </View>

        <View style={styles.driverRow}>
          {fallbackNearby.map((driver, index) => (
            <View key={driver.id} style={[styles.driverChip, index === 1 ? styles.driverChipActive : null]}>
              <Avatar initials={driver.initials} color={driver.avatarColor} size={34} />
              <View style={styles.driverChipText}>
                <AppText variant="label" color={colors.textOnPrimary} numberOfLines={1}>
                  {driver.firstName}
                </AppText>
                <AppText variant="caption" color={palette.emerald300} numberOfLines={1}>
                  {index === 0 ? 'Closest' : `${2 + index} min`}
                </AppText>
              </View>
            </View>
          ))}
        </View>

        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <View style={styles.rideSummary}>
            <View style={styles.flex}>
              <AppText variant="caption" color={colors.textMuted}>
                {ride.reference} · {category.name}
              </AppText>
              <AppText variant="bodyStrong" numberOfLines={1}>
                {ride.destination.name}
              </AppText>
            </View>
            <AppText variant="h3">{formatCurrency(ride.fare.total)}</AppText>
          </View>

          {!driverOnline ? (
            <Pressable
              onPress={() => {
                selectRole('driver');
                router.replace('/driver');
              }}
              style={styles.driverHint}
            >
              <ShieldCheck size={16} color={colors.primaryDark} strokeWidth={2.2} />
              <AppText variant="caption" color={colors.textSoft} style={styles.flex}>
                Want to accept this request yourself? Switch to driver mode.
              </AppText>
              <AppText variant="label" color={colors.primary}>
                Switch
              </AppText>
            </Pressable>
          ) : (
            <View style={styles.driverHint}>
              <ShieldCheck size={16} color={colors.primaryDark} strokeWidth={2.2} />
              <AppText variant="caption" color={colors.textSoft} style={styles.flex}>
                Your driver account is online. Open the Driver tab to accept this trip.
              </AppText>
            </View>
          )}

          <Button label="Cancel request" variant="outline" onPress={() => setCancelOpen(true)} />
        </View>
      </View>

      <BottomSheet
        visible={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel this request?"
        subtitle="A driver has not been assigned yet, so cancelling is free."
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
        <Button
          label="Keep waiting"
          variant="ghost"
          onPress={() => setCancelOpen(false)}
          style={styles.keepWaiting}
        />
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    paddingTop: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  radar: {
    height: 250,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  ring: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    borderWidth: 1.5,
    borderColor: palette.emerald400,
    backgroundColor: 'rgba(42, 160, 137, 0.08)',
  },
  radarCore: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: palette.emerald500,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  copy: {
    alignItems: 'center',
    paddingHorizontal: spacing.xxl,
    gap: spacing.sm,
  },
  subtitle: {
    maxWidth: 300,
  },
  driverRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  driverChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    maxWidth: 132,
  },
  driverChipText: {
    flexShrink: 1,
  },
  driverChipActive: {
    backgroundColor: 'rgba(244, 179, 61, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(244, 179, 61, 0.4)',
  },
  sheet: {
    marginTop: 'auto',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xxxl,
    borderTopRightRadius: radius.xxxl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    gap: spacing.md,
    ...shadows.sheet,
  },
  rideSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  driverHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryFaint,
    padding: spacing.md,
    borderRadius: radius.md,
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
  keepWaiting: {
    marginTop: spacing.xs,
  },
});
