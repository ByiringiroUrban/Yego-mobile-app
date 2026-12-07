import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { CircleCheck, Lock } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { CodeInput } from '@/components/ui/CodeInput';
import { PhoneField } from '@/components/common/PhoneField';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';

type Step = 'phone' | 'reset' | 'done';

export default function ForgotPasswordScreen() {
  const [step, setStep] = useState<Step>('phone');
  const [dial, setDial] = useState('+250');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | undefined>();

  const sendCode = () => {
    if (phone.replace(/\D/g, '').length < 8) {
      setError('Enter the phone number on your account.');
      return;
    }
    setError(undefined);
    setStep('reset');
  };

  const resetPin = () => {
    if (code.length !== 6) {
      setError('Enter the 6-digit code.');
      return;
    }
    if (pin.length !== 4) {
      setError('Choose a new 4-digit PIN.');
      return;
    }
    if (pin !== confirmPin) {
      setError('PINs do not match.');
      return;
    }
    setError(undefined);
    setStep('done');
  };

  if (step === 'done') {
    return (
      <Screen edges={['top']} padded>
        <ScreenHeader showBack={false} />
        <View style={styles.success}>
          <View style={styles.successIcon}>
            <CircleCheck size={34} color={colors.success} strokeWidth={2} />
          </View>
          <AppText variant="h1" align="center">
            PIN updated
          </AppText>
          <AppText variant="body" color={colors.textMuted} align="center" style={styles.successText}>
            Your new PIN is active on {dial} {phone}. Use it the next time you sign in.
          </AppText>
          <Button
            label="Back to sign in"
            onPress={() => router.replace('/login')}
            style={styles.successButton}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      edges={['top']}
      scroll
      avoidKeyboard
      footer={
        <Button
          label={step === 'phone' ? 'Send reset code' : 'Update PIN'}
          onPress={step === 'phone' ? sendCode : resetPin}
          icon={step === 'phone' ? undefined : Lock}
        />
      }
    >
      <ScreenHeader showBack onBack={() => (step === 'reset' ? setStep('phone') : router.back())} />

      <View style={styles.heading}>
        <AppText variant="h1">{step === 'phone' ? 'Reset your PIN' : 'Enter the code'}</AppText>
        <AppText variant="body" color={colors.textMuted}>
          {step === 'phone'
            ? 'We will send a verification code to the phone number on your account.'
            : `We sent a 6-digit code to ${dial} ${phone}. Then choose a new PIN.`}
        </AppText>
      </View>

      {step === 'phone' ? (
        <PhoneField
          value={phone}
          onChangeText={setPhone}
          dial={dial}
          onDialChange={setDial}
          error={error}
        />
      ) : (
        <View style={styles.form}>
          <CodeInput value={code} onChange={setCode} error={error} autoFocus />
          <TextField
            label="New PIN"
            placeholder="••••"
            value={pin}
            onChangeText={(text) => setPin(text.replace(/\D/g, '').slice(0, 4))}
            secureTextEntry
            keyboardType="number-pad"
            maxLength={4}
          />
          <TextField
            label="Confirm new PIN"
            placeholder="••••"
            value={confirmPin}
            onChangeText={(text) => setConfirmPin(text.replace(/\D/g, '').slice(0, 4))}
            secureTextEntry
            keyboardType="number-pad"
            maxLength={4}
          />
        </View>
      )}

      <View style={styles.tip}>
        <AppText variant="caption" color={colors.textMuted}>
          Preview build: any 6-digit code is accepted and the PIN update is simulated.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    marginTop: spacing.xs,
    marginBottom: spacing.xxl,
    gap: spacing.sm,
  },
  form: {
    gap: spacing.lg,
  },
  tip: {
    marginTop: spacing.xl,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  success: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingBottom: spacing.huge,
  },
  successIcon: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  successText: {
    maxWidth: 300,
  },
  successButton: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.huge,
  },
});
