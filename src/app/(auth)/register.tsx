import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { PhoneField } from '@/components/common/PhoneField';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import { useAuthStore, type RegistrationInput } from '@/store/auth/authStore';
import type { UserRole } from '@/types';

export default function RegisterScreen() {
  const params = useLocalSearchParams<{ role?: string }>();
  const role: UserRole = params.role === 'driver' ? 'driver' : 'passenger';

  const setPendingRegistration = (input: RegistrationInput) =>
    useAuthStore.setState({ pendingRegistration: input });
  const requestOtp = useAuthStore((s) => s.requestOtp);

  const [fullName, setFullName] = useState('');
  const [dial, setDial] = useState('+250');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  const handleSubmit = async () => {
    const nextErrors: Record<string, string> = {};
    if (fullName.trim().length < 3) nextErrors.fullName = 'Enter your full name as on your ID.';
    if (phone.replace(/\D/g, '').length < 8) nextErrors.phone = 'Enter a valid phone number.';
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'That email looks incomplete.';
    if (pin.length !== 4) nextErrors.pin = 'Choose a 4-digit PIN.';
    if (confirmPin !== pin) nextErrors.confirmPin = 'PINs do not match.';
    if (!accepted) nextErrors.terms = 'Please accept the terms to continue.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const displayPhone = `${dial} ${phone.replace(/\D/g, '')}`;
    setPendingRegistration({
      fullName: fullName.trim(),
      phone: displayPhone,
      email: email.trim() || undefined,
      role,
      pin,
    });

    setSending(true);
    const sent = await requestOtp(displayPhone, role);
    setSending(false);
    if (!sent.ok) {
      setErrors({ phone: sent.error ?? 'Could not send the code. Try again.' });
      return;
    }
    router.push({ pathname: '/otp', params: { role, mode: 'register' } });
  };

  return (
    <Screen
      edges={['top']}
      scroll
      avoidKeyboard
      footer={<Button label="Create account" onPress={handleSubmit} loading={sending} />}
    >
      <ScreenHeader showBack onBack={() => router.back()} />

      <View style={styles.heading}>
        <AppText variant="h1">Create your account</AppText>
        <AppText variant="body" color={colors.textMuted}>
          {role === 'driver'
            ? 'Start with your details. You will add documents and vehicle information next.'
            : 'A few details and you are ready to ride across Kigali.'}
        </AppText>
      </View>

      <View style={styles.form}>
        <TextField
          label="Full name"
          placeholder="Aline Mutoni"
          value={fullName}
          onChangeText={setFullName}
          error={errors.fullName}
          autoCapitalize="words"
          autoComplete="name"
        />

        <PhoneField
          value={phone}
          onChangeText={setPhone}
          dial={dial}
          onDialChange={setDial}
          error={errors.phone}
        />

        <TextField
          label="Email (optional)"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          hint="Receipts and trip summaries are sent here."
        />

        <TextField
          label="Create a 4-digit PIN"
          placeholder="••••"
          value={pin}
          onChangeText={(text) => setPin(text.replace(/\D/g, '').slice(0, 4))}
          error={errors.pin}
          secureTextEntry
          keyboardType="number-pad"
          maxLength={4}
        />

        <TextField
          label="Confirm PIN"
          placeholder="••••"
          value={confirmPin}
          onChangeText={(text) => setConfirmPin(text.replace(/\D/g, '').slice(0, 4))}
          error={errors.confirmPin}
          secureTextEntry
          keyboardType="number-pad"
          maxLength={4}
        />

        <Pressable
          onPress={() => setAccepted(!accepted)}
          style={styles.termsRow}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: accepted }}
        >
          <View style={[styles.checkbox, accepted ? styles.checkboxActive : null]}>
            {accepted ? <Check size={13} color={colors.textOnPrimary} strokeWidth={3} /> : null}
          </View>
          <AppText variant="caption" color={colors.textMuted} style={styles.termsText}>
            I agree to the{' '}
            <AppText variant="caption" color={colors.primary} onPress={() => router.push({ pathname: '/legal', params: { doc: 'terms' } })}>
              Terms of Service
            </AppText>{' '}
            and{' '}
            <AppText variant="caption" color={colors.primary} onPress={() => router.push({ pathname: '/legal', params: { doc: 'privacy' } })}>
              Privacy Policy
            </AppText>
            .
          </AppText>
        </Pressable>
        {errors.terms ? (
          <AppText variant="caption" color={colors.danger}>
            {errors.terms}
          </AppText>
        ) : null}
      </View>

      <View style={styles.footerLink}>
        <AppText variant="caption" color={colors.textMuted}>
          Already registered?{' '}
          <AppText variant="bodyStrong" color={colors.primary} onPress={() => router.replace({ pathname: '/login', params: { role } })}>
            Sign in
          </AppText>
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
    gap: spacing.sm,
  },
  form: {
    gap: spacing.lg,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: radius.xs - 2,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  termsText: {
    flex: 1,
    lineHeight: 18,
  },
  footerLink: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
});
