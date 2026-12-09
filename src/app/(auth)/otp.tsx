import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Clock, Sparkles } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { CodeInput } from '@/components/ui/CodeInput';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useResendTimer } from '@/hooks/useCountdown';
import { useAuthStore } from '@/store/auth/authStore';

export default function OtpScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode = params.mode === 'register' ? 'register' : 'login';

  const pendingPhone = useAuthStore((s) => s.pendingPhone);
  const pendingRole = useAuthStore((s) => s.pendingRole);
  const pendingRegistration = useAuthStore((s) => s.pendingRegistration);
  const devCode = useAuthStore((s) => s.devCode);
  const verifyOtp = useAuthStore((s) => s.verifyOtp);
  const resendOtp = useAuthStore((s) => s.resendOtp);
  const register = useAuthStore((s) => s.register);

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const { remaining, canResend, restart } = useResendTimer(30);

  const submit = async (value = code) => {
    if (verifying) return;
    setVerifying(true);
    setError(undefined);

    if (mode === 'register' && pendingRegistration) {
      const created = register(pendingRegistration);
      if (!created.ok) {
        setError(created.error);
        setVerifying(false);
        return;
      }
    }

    const result = await verifyOtp(value);
    setVerifying(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.replace(pendingRole === 'driver' ? '/driver' : '/home');
  };

  useEffect(() => {
    if (code.length === 6) {
      const timeout = setTimeout(() => {
        void submit(code);
      }, 180);
      return () => clearTimeout(timeout);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const resend = async () => {
    setResending(true);
    const result = await resendOtp();
    setResending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(undefined);
    restart();
    setCode('');
  };

  return (
    <Screen edges={['top']} scroll avoidKeyboard>
      <ScreenHeader showBack onBack={() => router.back()} />

      <View style={styles.heading}>
        <AppText variant="h1">Verify your number</AppText>
        <AppText variant="body" color={colors.textMuted} style={styles.subtitle}>
          We sent a 6-digit code to{' '}
          <AppText variant="bodyStrong" color={colors.text}>
            {pendingPhone || '+250 788 000 000'}
          </AppText>
          . Enter it below to continue.
        </AppText>
      </View>

      <CodeInput
        value={code}
        onChange={(value) => {
          setCode(value);
          if (error) setError(undefined);
        }}
        error={error}
        autoFocus
      />

      <View style={styles.resendRow}>
        {canResend ? (
          <Pressable onPress={() => void resend()} hitSlop={8} disabled={resending}>
            <AppText variant="bodyStrong" color={colors.primary}>
              {resending ? 'Sending…' : 'Resend code'}
            </AppText>
          </Pressable>
        ) : (
          <View style={styles.timer}>
            <Clock size={14} color={colors.textMuted} strokeWidth={2.2} />
            <AppText variant="caption" color={colors.textMuted}>
              Resend code in 0:{remaining.toString().padStart(2, '0')}
            </AppText>
          </View>
        )}
      </View>

      <View style={styles.actions}>
        <Button
          label="Verify"
          onPress={() => void submit()}
          loading={verifying}
          disabled={code.length < 6}
        />
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.changeNumber}>
          <AppText variant="caption" color={colors.textMuted}>
            Wrong number?{' '}
            <AppText variant="bodyStrong" color={colors.primary}>
              Change it
            </AppText>
          </AppText>
        </Pressable>
      </View>

      {devCode ? (
        <View style={styles.demoCard}>
          <View style={styles.demoHeader}>
            <Sparkles size={15} color={colors.primaryDark} strokeWidth={2.2} />
            <AppText variant="label" color={colors.primaryDark}>
              Demo code
            </AppText>
          </View>
          <AppText variant="caption" color={colors.textSoft}>
            The server sent no SMS, so it returned the code to the app. Turn this off with
            ALLOW_DEV_OTP=false on the server.
          </AppText>
          <Button
            label={`Use ${devCode}`}
            variant="secondary"
            size="sm"
            onPress={() => setCode(devCode)}
            style={styles.demoButton}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    marginTop: spacing.md,
    marginBottom: spacing.xxl,
    gap: spacing.sm,
  },
  subtitle: {
    maxWidth: 330,
    lineHeight: 22,
  },
  resendRow: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actions: {
    marginTop: spacing.xxl,
    gap: spacing.md,
  },
  changeNumber: {
    alignSelf: 'center',
    paddingVertical: spacing.xs,
  },
  demoCard: {
    marginTop: spacing.xxl,
    backgroundColor: colors.primaryFaint,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  demoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  demoButton: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.xl,
  },
});
