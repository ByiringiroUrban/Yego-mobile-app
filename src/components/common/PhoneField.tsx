import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Check, ChevronDown } from 'lucide-react-native';
import { countries } from '@/constants/brand';
import { colors, radius, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { TextField } from '@/components/ui/TextField';

interface Props {
  value: string;
  onChangeText: (value: string) => void;
  dial: string;
  onDialChange: (dial: string) => void;
  error?: string;
  autoFocus?: boolean;
}

export function PhoneField({ value, onChangeText, dial, onDialChange, error, autoFocus }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const current = countries.find((country) => country.dial === dial) ?? countries[0];

  return (
    <>
      <TextField
        label="Phone number"
        placeholder="788 000 000"
        keyboardType="phone-pad"
        value={value}
        onChangeText={onChangeText}
        error={error}
        autoFocus={autoFocus}
        prefix={
          <Pressable
            onPress={() => setSheetOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Select country code"
            style={styles.prefix}
          >
            <AppText variant="bodyStrong">{current.code}</AppText>
            <AppText variant="bodyStrong" color={colors.primary}>
              {current.dial}
            </AppText>
            <ChevronDown size={14} color={colors.textMuted} strokeWidth={2.4} />
          </Pressable>
        }
      />

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Country code"
        subtitle="Choose where your number is registered"
      >
        <View style={styles.list}>
          {countries.map((country) => {
            const active = country.dial === dial;
            return (
              <Pressable
                key={country.code}
                onPress={() => {
                  onDialChange(country.dial);
                  setSheetOpen(false);
                }}
                style={({ pressed }) => [styles.row, active ? styles.rowActive : null, pressed ? styles.pressed : null]}
              >
                <View style={styles.badge}>
                  <AppText variant="label" color={colors.primaryDark}>
                    {country.code}
                  </AppText>
                </View>
                <View style={styles.rowText}>
                  <AppText variant="bodyStrong">{country.country}</AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {country.dial}
                  </AppText>
                </View>
                {active ? <Check size={18} color={colors.primary} strokeWidth={2.6} /> : null}
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  prefix: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingRight: spacing.sm,
    marginRight: 2,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  list: {
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
  },
  rowActive: {
    backgroundColor: colors.primaryFaint,
  },
  pressed: {
    opacity: 0.7,
  },
  badge: {
    width: 40,
    height: 28,
    borderRadius: radius.xs,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
  },
});
