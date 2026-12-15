import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Lock, ShieldCheck } from 'lucide-react-native';
import { colors, gradients, palette, radius, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/common/Logo';
import { PhoneField } from '@/components/common/PhoneField';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAuthStore } from '@/store/auth/authStore';
import type { UserRole } from '@/types';

export default function LoginScreen() {
  const params = useLocalSearchParams<{ role?: string }>();
  const selectRole = useAuthStore((s) => s.selectRole);
  const requestOtp = useAuthStore((s) => s.requestOtp);

  const [role, setRole] = useState<UserRole>(params.role === 'driver' ? 'driver' : 'passenger');
  const [dial, setDial] = useState('+250');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [sending, setSending] = useState(false);

  const handleContinue = async () => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 8) {
      setError('Enter a valid phone number, e.g. 788 000 000.');
      return;
    }
    setError(undefined);
    setSending(true);
    const result = await requestOtp(`${dial} ${digits}`, role);
    setSending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push({ pathname: '/otp', params: { role, mode: 'login' } });
  };

  return (
    <Screen edges={['top']} scroll avoidKeyboard>
      <ScreenHeader showBack onBack={() => router.back()} />

      <LinearGradient
        colors={gradients.brand}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroTop}>
          <Logo size={42} showWordmark={false} />
          <View style={styles.heroBadge}>
            <ShieldCheck size={13} color={palette.emerald200} strokeWidth={2.4} />
            <AppText variant="overline" color={palette.emerald200}>
              {role === 'driver' ? 'Driver partner' : 'Rider account'}
            </AppText>
          </View>
        </View>
        <AppText variant="h1" color={colors.textOnPrimary} style={styles.heroTitle}>
          {role === 'driver' ? 'Drive with Genda' : 'Welcome back'}
        </AppText>
        <AppText variant="body" color={palette.emerald200} style={styles.heroSubtitle}>
          {role === 'driver'
            ? 'Sign in to go online, accept trips and track your earnings.'
            : 'Sign in with the phone number linked to your Genda account.'}
        </AppText>
      </LinearGradient>

      <View style={styles.form}>
        <PhoneField
          value={phone}
          onChangeText={(text) => {
            setPhone(text);
            if (error) setError(undefined);
          }}
          dial={dial}
          onDialChange={setDial}
          error={error}
        />

        <Button
          label="Continue"
          onPress={handleContinue}
          icon={ArrowRight}
          iconPosition="right"
          loading={sending}
        />

        <View style={styles.switchRow}>
          <Pressable
            onPress={() => {
              const next: UserRole = role === 'driver' ? 'passenger' : 'driver';
              setRole(next);
              selectRole(next);
            }}
            hitSlop={6}
          >
            <AppText variant="caption" color={colors.primary}>
              {role === 'driver' ? 'Book a ride instead' : 'I want to drive instead'}
            </AppText>
          </Pressable>
          <Pressable onPress={() => router.push('/forgot-password')} hitSlop={6}>
            <AppText variant="caption" color={colors.primary}>
              Forgot your PIN?
            </AppText>
          </Pressable>
        </View>

        <View style={styles.divider}>
          <View style={styles.line} />
          <AppText variant="caption" color={colors.textFaint}>
            New to Genda?
          </AppText>
          <View style={styles.line} />
        </View>

        <Button
          label="Create an account"
          variant="outline"
          onPress={() => router.push({ pathname: '/register', params: { role } })}
        />

        <AlertBanner
          icon={Lock}
          tone="info"
          message="We send a 6-digit code by SMS. While the server runs in preview mode, the code also shows on the next screen."
          style={styles.banner}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radius.xxl,
    padding: spacing.xl,
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  heroTitle: {
    marginTop: spacing.md,
    letterSpacing: -0.8,
  },
  heroSubtitle: {
    maxWidth: 300,
  },
  form: {
    gap: spacing.lg,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -spacing.xs,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginVertical: spacing.xs,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  banner: {
    marginTop: spacing.xs,
  },
});
