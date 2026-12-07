import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Banknote, Smartphone, Wallet } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { PAYMENT_METHODS } from '@/constants/vehicles';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { usePassengerStore } from '@/store/passenger/passengerStore';

const ICONS = { cash: Banknote, mtn_momo: Smartphone, airtel_money: Wallet } as const;

export default function PaymentMethodsScreen() {
  const defaultPaymentMethodId = usePassengerStore((s) => s.defaultPaymentMethodId);
  const setDefaultPaymentMethod = usePassengerStore((s) => s.setDefaultPaymentMethod);
  const [flash, setFlash] = useState<string | undefined>();

  return (
    <Screen edges={['top']} scroll>
      <ScreenHeader title="Payment methods" />

      <AppText variant="body" color={colors.textMuted} style={styles.intro}>
        Choose the method used for new rides. You can still change it per trip at checkout.
      </AppText>

      <View style={styles.list}>
        {PAYMENT_METHODS.map((method) => {
          const active = method.id === defaultPaymentMethodId;
          const Icon = ICONS[method.id];
          return (
            <Pressable
              key={method.id}
              onPress={() => {
                setDefaultPaymentMethod(method.id);
                setFlash(`${method.label} is now your default payment method.`);
              }}
              style={[styles.method, active ? styles.methodActive : null]}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
            >
              <View style={[styles.icon, active ? styles.iconActive : null]}>
                <Icon size={19} color={active ? colors.textOnPrimary : colors.primary} strokeWidth={2.1} />
              </View>
              <View style={styles.flex}>
                <View style={styles.methodTitle}>
                  <AppText variant="bodyStrong">{method.label}</AppText>
                  {active ? <Badge label="Default" tone="primary" size="sm" /> : null}
                </View>
                <AppText variant="caption" color={colors.textMuted}>
                  {method.description}
                </AppText>
                <AppText variant="caption" color={colors.textFaint}>
                  {method.detail}
                </AppText>
              </View>
              <View style={[styles.radio, active ? styles.radioActive : null]} />
            </Pressable>
          );
        })}
      </View>

      {flash ? <AlertBanner tone="success" message={flash} style={styles.flash} /> : null}

      <Card style={styles.infoCard} tone="muted">
        <AppText variant="label">Adding cards</AppText>
        <AppText variant="caption" color={colors.textMuted} style={styles.infoText}>
          Card payments and wallet top-ups arrive once the payment service is connected. Mobile money
          and cash work offline in this preview.
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  intro: {
    marginTop: spacing.sm,
  },
  list: {
    marginTop: spacing.lg,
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
  icon: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconActive: {
    backgroundColor: colors.primary,
  },
  methodTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
  flash: {
    marginTop: spacing.lg,
  },
  infoCard: {
    marginTop: spacing.xl,
    gap: spacing.xs,
  },
  infoText: {
    lineHeight: 18,
  },
});
