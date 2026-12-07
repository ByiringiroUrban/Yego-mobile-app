import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { CarFront, Check, ShieldCheck, UserRound, Wallet } from 'lucide-react-native';
import { colors, palette, radius, shadows, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAuthStore } from '@/store/auth/authStore';
import type { UserRole } from '@/types';

const OPTIONS: {
  role: UserRole;
  title: string;
  description: string;
  icon: typeof UserRound;
  points: string[];
}[] = [
  {
    role: 'passenger',
    title: "I need a ride",
    description: 'Book a moto or taxi and travel across Kigali.',
    icon: UserRound,
    points: ['Fares up front', 'Live tracking', 'Pay with MoMo or cash'],
  },
  {
    role: 'driver',
    title: 'I want to drive',
    description: 'Accept trips, manage your availability and track earnings.',
    icon: CarFront,
    points: ['Flexible hours', 'Daily earnings summary', 'Verified partner support'],
  },
];

export default function RoleScreen() {
  const [selected, setSelected] = useState<UserRole>('passenger');
  const selectRole = useAuthStore((s) => s.selectRole);

  const handleContinue = () => {
    selectRole(selected);
    router.push({ pathname: '/login', params: { role: selected } });
  };

  return (
    <Screen
      edges={['top']}
      scroll
      footer={<Button label="Continue" onPress={handleContinue} />}
    >
      <ScreenHeader title="" showBack onBack={() => router.back()} />
      <View style={styles.heading}>
        <AppText variant="h1">How will you use Genda?</AppText>
        <AppText variant="body" color={colors.textMuted} style={styles.subtitle}>
          You can switch between passenger and driver mode later from your profile.
        </AppText>
      </View>

      <View style={styles.options}>
        {OPTIONS.map((option) => {
          const active = option.role === selected;
          const Icon = option.icon;
          return (
            <Pressable
              key={option.role}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              onPress={() => setSelected(option.role)}
              style={({ pressed }) => [
                styles.card,
                active ? styles.cardActive : null,
                pressed ? styles.pressed : null,
              ]}
            >
              <View style={styles.cardTop}>
                <View style={[styles.iconWrap, active ? styles.iconWrapActive : null]}>
                  <Icon
                    size={22}
                    color={active ? colors.textOnPrimary : colors.primary}
                    strokeWidth={2}
                  />
                </View>
                <View style={styles.cardText}>
                  <AppText variant="h3">{option.title}</AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {option.description}
                  </AppText>
                </View>
                <View style={[styles.radio, active ? styles.radioActive : null]}>
                  {active ? <Check size={12} color={colors.textOnPrimary} strokeWidth={3} /> : null}
                </View>
              </View>
              <View style={styles.points}>
                {option.points.map((point) => (
                  <View key={point} style={styles.pointRow}>
                    <View style={styles.pointDot} />
                    <AppText variant="caption" color={colors.textSoft}>
                      {point}
                    </AppText>
                  </View>
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.trustRow}>
        <View style={styles.trustItem}>
          <ShieldCheck size={16} color={colors.primary} strokeWidth={2.2} />
          <AppText variant="caption" color={colors.textMuted}>
            Verified drivers
          </AppText>
        </View>
        <View style={styles.trustItem}>
          <Wallet size={16} color={colors.primary} strokeWidth={2.2} />
          <AppText variant="caption" color={colors.textMuted}>
            Transparent fares
          </AppText>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
    gap: spacing.sm,
  },
  subtitle: {
    maxWidth: 330,
  },
  options: {
    gap: spacing.md,
  },
  card: {
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadows.card,
  },
  cardActive: {
    borderColor: colors.primary,
    backgroundColor: palette.emerald50,
  },
  pressed: {
    opacity: 0.95,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.primary,
  },
  cardText: {
    flex: 1,
    gap: 2,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  points: {
    gap: 6,
    paddingLeft: 2,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pointDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.primaryLight,
  },
  trustRow: {
    flexDirection: 'row',
    gap: spacing.xl,
    marginTop: spacing.xl,
    justifyContent: 'center',
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
