import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Banknote,
  CircleCheck,
  Lock,
  Smartphone,
  Wallet,
} from 'lucide-react-native';
import { colors, palette, radius, shadows, spacing } from '@/constants/theme';
import { PAYMENT_METHODS } from '@/constants/vehicles';
import type { PaymentMethodId } from '@/types';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FareSummary } from '@/components/ride/FareSummary';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useRideStore } from '@/store/ride/rideStore';
import { usePassengerStore } from '@/store/passenger/passengerStore';
import { formatCurrency, formatDistance, formatDuration } from '@/utils/format';

const METHOD_ICONS = { cash: Banknote, mtn_momo: Smartphone, airtel_money: Wallet } as const;

export default function PaymentScreen() {
  const insets = useSafeAreaInsets();
  const ride = useRideStore((s) => s.currentRide);
  const payments = useRideStore((s) => s.payments);
  const payRide = useRideStore((s) => s.payRide);
  const defaultMethod = usePassengerStore((s) => s.defaultPaymentMethodId);

  const [methodId, setMethodId] = useState<PaymentMethodId>(ride?.paymentMethodId ?? defaultMethod);
  const [stage, setStage] = useState<'review' | 'processing' | 'paid'>('review');
  const [failure, setFailure] = useState<string | undefined>();

  useEffect(() => {
    if (!ride) router.replace('/home');
  }, [ride]);

  const record = useMemo(() => payments.find((payment) => payment.rideId === ride?.id), [payments, ride?.id]);

  if (!ride) return null;

  const tripEnded = ride.status === 'completed';
  const method = PAYMENT_METHODS.find((m) => m.id === methodId) ?? PAYMENT_METHODS[0];

  const pay = async () => {
    setStage('processing');
    setFailure(undefined);
    const record = await payRide(methodId);
    if (record) {
      setStage('paid');
      return;
    }
    setStage('review');
    setFailure('The payment was not saved. Check your connection and try again.');
  };

  if (stage === 'paid' || record) {
    return (
      <Screen edges={['top', 'bottom']} padded>
        <View style={styles.paidBody}>
          <View style={styles.paidIcon}>
            <CircleCheck size={40} color={colors.success} strokeWidth={1.8} />
          </View>
          <AppText variant="h1" align="center">
            Payment confirmed
          </AppText>
          <AppText variant="body" color={colors.textMuted} align="center" style={styles.paidSubtitle}>
            {formatCurrency(ride.fare.total)} paid with {method.label}
          </AppText>
          <Badge label={record?.reference ?? 'Simulated receipt'} tone="neutral" style={styles.reference} />

          <View style={styles.receipt}>
            <FareSummary fare={ride.fare} totalLabel="Amount paid" />
          </View>
        </View>
        <Button
          label="Rate your driver"
          onPress={() => router.replace('/trip-complete')}
          style={{ marginBottom: Math.max(insets.bottom, spacing.md) }}
        />
      </Screen>
    );
  }

  if (stage === 'processing') {
    return (
      <Screen edges={['top', 'bottom']} padded>
        <View style={styles.processingBody}>
          <View style={styles.processingIcon}>
            <Lock size={26} color={colors.primary} strokeWidth={2} />
          </View>
          <AppText variant="h2" align="center">
            Processing payment
          </AppText>
          <AppText variant="body" color={colors.textMuted} align="center">
            Confirming {formatCurrency(ride.fare.total)} with {method.label}…
          </AppText>
          <View style={styles.processingDots}>
            {[0, 1, 2].map((dot) => (
              <View key={dot} style={[styles.processingDot, dot === 1 ? styles.processingDotActive : null]} />
            ))}
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      edges={['top']}
      scroll
      footer={
                  <Button
            label={`Pay ${formatCurrency(ride.fare.total)}`}
            onPress={() => void pay()}
            disabled={!tripEnded}
            icon={Lock}
          />
      }
    >
      <ScreenHeader title="Payment" onBack={() => router.back()} />

      {failure ? <AlertBanner tone="danger" message={failure} /> : null}

      <View style={styles.amountCard}>
        <AppText variant="overline" color={palette.emerald200}>
          Total fare
        </AppText>
        <AppText variant="display" color={colors.textOnPrimary} style={styles.amount}>
          {formatCurrency(ride.fare.total)}
        </AppText>
        <View style={styles.amountMeta}>
          <AppText variant="caption" color={palette.emerald200}>
            {formatDistance(ride.distanceKm)} · {formatDuration(ride.durationMin)} · {ride.reference}
          </AppText>
        </View>
      </View>

      {!tripEnded ? (
        <AlertBanner
          tone="info"
          title="Trip still in progress"
          message="The final amount becomes payable once your driver ends the trip."
          style={styles.banner}
        />
      ) : null}

      <AppText variant="h3" style={styles.sectionTitle}>
        Choose a payment method
      </AppText>
      <View style={styles.methods}>
        {PAYMENT_METHODS.map((option) => {
          const active = option.id === methodId;
          const Icon = METHOD_ICONS[option.id];
          return (
            <Pressable
              key={option.id}
              onPress={() => setMethodId(option.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              style={[styles.method, active ? styles.methodActive : null]}
            >
              <View style={[styles.methodIcon, active ? styles.methodIconActive : null]}>
                <Icon
                  size={19}
                  color={active ? colors.textOnPrimary : colors.primary}
                  strokeWidth={2.1}
                />
              </View>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{option.label}</AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {option.detail}
                </AppText>
              </View>
              <View style={[styles.radio, active ? styles.radioActive : null]} />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.breakdown}>
        <AppText variant="h3" style={styles.sectionTitle}>
          Fare breakdown
        </AppText>
        <FareSummary fare={ride.fare} />
      </View>

      <AlertBanner
        tone="warning"
        message="Payments in this preview are simulated. No money leaves your wallet and no gateway is contacted."
        style={styles.banner}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  amountCard: {
    backgroundColor: colors.primaryDeep,
    borderRadius: radius.xxl,
    padding: spacing.xl,
    gap: 2,
  },
  amount: {
    fontSize: 36,
    lineHeight: 42,
  },
  amountMeta: {
    marginTop: spacing.xs,
  },
  banner: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  methods: {
    gap: spacing.sm,
  },
  method: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  methodActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryFaint,
  },
  methodIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodIconActive: {
    backgroundColor: colors.primary,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  radioActive: {
    borderWidth: 6,
    borderColor: colors.primary,
  },
  breakdown: {
    marginTop: spacing.lg,
  },
  paidBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  paidIcon: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  paidSubtitle: {
    maxWidth: 280,
  },
  reference: {
    marginTop: spacing.xs,
  },
  receipt: {
    alignSelf: 'stretch',
    marginTop: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  processingBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  processingIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  processingDots: {
    flexDirection: 'row',
    gap: 6,
    marginTop: spacing.md,
  },
  processingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.borderStrong,
  },
  processingDotActive: {
    backgroundColor: colors.primary,
  },
});
