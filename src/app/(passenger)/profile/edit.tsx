import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { CircleCheck } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import { useAuthStore } from '@/store/auth/authStore';
import { initialsOf } from '@/utils/format';

const AVATAR_COLORS = ['#0C6B58', '#2F6FE0', '#6D45D9', '#DE9416', '#D2453F', '#17915F'];

export default function EditProfileScreen() {
  const passenger = useAuthStore((s) => s.passenger);
  const updatePassenger = useAuthStore((s) => s.updatePassenger);

  const [fullName, setFullName] = useState(passenger.fullName);
  const [email, setEmail] = useState(passenger.email ?? '');
  const [phone, setPhone] = useState(passenger.phone);
  const [avatarColor, setAvatarColor] = useState(passenger.avatarColor);
  const [error, setError] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);

  const save = () => {
    if (fullName.trim().length < 3) {
      setError('Enter your full name.');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('That email address looks incomplete.');
      return;
    }
    setError(undefined);
    updatePassenger({
      fullName: fullName.trim(),
      firstName: fullName.trim().split(' ')[0],
      initials: initialsOf(fullName),
      email: email.trim() || undefined,
      phone: phone.trim(),
      avatarColor,
    });
    setSaved(true);
    setTimeout(() => router.back(), 900);
  };

  return (
    <Screen edges={['top']} scroll avoidKeyboard>
      <ScreenHeader title="Personal information" />

      <Card style={styles.avatarCard}>
        <Avatar initials={initialsOf(fullName || passenger.fullName)} color={avatarColor} size={72} />
        <AppText variant="caption" color={colors.textMuted} align="center">
          Choose your avatar colour
        </AppText>
        <View style={styles.colorRow}>
          {AVATAR_COLORS.map((color) => (
            <Pressable
              key={color}
              onPress={() => setAvatarColor(color)}
              accessibilityLabel={`Avatar colour ${color}`}
              style={[
                styles.swatch,
                { backgroundColor: color },
                avatarColor === color ? styles.swatchActive : null,
              ]}
            >
              {avatarColor === color ? (
                <CircleCheck size={15} color={colors.surface} strokeWidth={2.6} />
              ) : null}
            </Pressable>
          ))}
        </View>
      </Card>

      <View style={styles.form}>
        <TextField
          label="Full name"
          value={fullName}
          onChangeText={(text) => {
            setFullName(text);
            if (error) setError(undefined);
          }}
          autoCapitalize="words"
        />
        <TextField
          label="Phone number"
          value={phone}
          onChangeText={(text) => {
            setPhone(text);
            if (error) setError(undefined);
          }}
          keyboardType="phone-pad"
          hint="Used to sign in and receive trip updates."
        />
        <TextField
          label="Email"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            if (error) setError(undefined);
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="you@example.com"
          error={error}
        />
        <AlertBanner
          tone="info"
          message="Changes are stored on this device. Profile sync arrives with the backend."
        />
      </View>

      <Button
        label={saved ? 'Saved' : 'Save changes'}
        onPress={save}
        loading={saved}
        style={styles.save}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatarCard: {
    marginTop: spacing.sm,
    alignItems: 'center',
    gap: spacing.md,
  },
  colorRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchActive: {
    borderWidth: 2,
    borderColor: colors.accent,
  },
  form: {
    marginTop: spacing.lg,
    gap: spacing.lg,
  },
  save: {
    marginTop: spacing.xl,
  },
});
