import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ticket } from 'lucide-react-native';
import { colors, palette, spacing } from '@/constants/theme';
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
  const verifyTripCode = useRideStore((s) => s.verifyTripCode);
  const clearRide = useRideStore((s) => s.clearRide);

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!ride) {
      router.replace('/driver');
      return;
    }
    if (ride.status === 'cancelled') {
      clearRide();
      router.replace('/driver');
      return;
    }
    // A correct code starts the trip on the server.
    if (ride.status === 'in_progress') router.replace('/driver/trip');
    else if (ride.status === 'completed') router.replace('/driver/complete');
  }, [clearRide, ride]);

  if (!ride) return null;

  const verify = async () => {
    setChecking(true);
    const result = await verifyTripCode(code);
    setChecking(false);
    if (!result.ok) {
      setError(result.error);
      setCode('');
    }
  };

  return (
    <Screen
      edges={['top']}
      scroll
      avoidKeyboard
      footer={
        <Button
          label="Verify and start"
          onPress={() => void verify()}
          loading={checking}
          disabled={code.length !== TRIP_CODE_LENGTH}
          icon={Ticket}
        />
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

      {ride.simulated ? (
        <AlertBanner
          tone="info"
          title="Demo trip"
          message={`This simulated ride accepts the code ${ride.tripCode}. On a real ride only the passenger sees the code.`}
          style={styles.hint}
        />
      ) : null}

      <Button
        label="Passenger not here"
        variant="ghost"
        size="sm"
        onPress={() => router.replace('/driver/pickup')}
        style={styles.notHere}
      />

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
  notHere: {
    marginTop: spacing.lg,
    alignSelf: 'center',
  },
});
