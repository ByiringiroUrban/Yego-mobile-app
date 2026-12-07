import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleCheck, Play, Ticket } from 'lucide-react-native';
import { colors, palette, radius, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CodeInput } from '@/components/ui/CodeInput';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useRideStore } from '@/store/ride/rideStore';
import { TRIP_CODE_LENGTH } from '@/constants/config';
import { formatCurrency } from '@/utils/format';

export default function DriverVerifyScreen() {
  const insets = useSafeAreaInsets();
  const ride = useRideStore((s) => s.currentRide);
  const checkTripCode = useRideStore((s) => s.checkTripCode);
  const startTrip = useRideStore((s) => s.startTrip);

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    if (!ride) {
      router.replace('/driver');
      return;
    }
    if (ride.status === 'in_progress') router.replace('/driver/trip');
    else if (ride.status === 'completed') router.replace('/driver/complete');
  }, [ride]);

  if (!ride) return null;

  const verify = () => {
    const result = checkTripCode(code);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(undefined);
    setVerified(true);
  };

  return (
    <Screen
      edges={['top']}
      scroll
      avoidKeyboard
      footer={
        verified ? (
          <Button
            label="Start trip"
            icon={Play}
            onPress={() => {
              startTrip();
              router.replace('/driver/trip');
            }}
          />
        ) : (
          <Button
            label="Verify code"
            onPress={verify}
            disabled={code.length !== TRIP_CODE_LENGTH}
            icon={Ticket}
          />
        )
      }
    >
      <ScreenHeader title="Trip start code" onBack={() => router.replace('/driver/pickup')} />

      <Card tone="dark" style={styles.passengerCard}>
        <AppText variant="overline" color={palette.emerald200}>
          Passenger
        </AppText>
        <AppText variant="h2" color={colors.textOnPrimary} numberOfLines={1}>
          {ride.passengerName}
        </AppText>
        <AppText variant="caption" color={palette.emerald200} numberOfLines={1}>
          {ride.pickup.name} → {ride.destination.name}
        </AppText>
        <View style={styles.earningRow}>
          <AppText variant="bodyStrong" color={colors.textOnPrimary}>
            {formatCurrency(ride.fare.driverEarnings)}
          </AppText>
          <AppText variant="caption" color={palette.emerald200}>
            your earnings
          </AppText>
        </View>
      </Card>

      {verified ? (
        <View style={styles.success}>
          <View style={styles.successIcon}>
            <CircleCheck size={38} color={colors.success} strokeWidth={1.9} />
          </View>
          <AppText variant="h2" align="center">
            Code verified
          </AppText>
          <AppText variant="body" color={colors.textMuted} align="center" style={styles.successText}>
            You are with the right passenger. Confirm both of you are ready, then start the trip.
          </AppText>
        </View>
      ) : (
        <>
          <View style={styles.heading}>
            <AppText variant="h1" align="center">
              Enter the passenger code
            </AppText>
            <AppText variant="body" color={colors.textMuted} align="center" style={styles.subtitle}>
              Ask {ride.passengerName.split(' ')[0]} for the 4-digit trip code shown on their app.
            </AppText>
          </View>

          <CodeInput
            length={TRIP_CODE_LENGTH}
            value={code}
            onChange={(value) => {
              setCode(value);
              if (error) setError(undefined);
            }}
            error={error}
            autoFocus
          />

          <AlertBanner
            tone="info"
            title="Preview hint"
            message={`In this demo the passenger code is ${ride.tripCode}. In the live app only the passenger sees it.`}
            style={styles.hint}
          />

          <Button
            label="Passenger not here"
            variant="ghost"
            size="sm"
            onPress={() => router.replace('/driver/pickup')}
            style={styles.notHere}
          />
        </>
      )}

      <View style={{ height: insets.bottom }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  passengerCard: {
    marginTop: spacing.sm,
    gap: 2,
  },
  earningRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: spacing.sm,
  },
  heading: {
    marginTop: spacing.xxl,
    marginBottom: spacing.xl,
    gap: spacing.sm,
  },
  subtitle: {
    maxWidth: 300,
  },
  hint: {
    marginTop: spacing.xl,
  },
  success: {
    alignItems: 'center',
    marginTop: spacing.xxl,
    gap: spacing.sm,
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  successText: {
    maxWidth: 300,
  },
  notHere: {
    marginTop: spacing.lg,
    alignSelf: 'center',
  },
});
