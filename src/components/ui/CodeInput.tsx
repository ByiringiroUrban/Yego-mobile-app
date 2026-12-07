import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { colors, fontFamily, radius } from '@/constants/theme';
import { AppText } from './AppText';

interface Props {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  autoFocus?: boolean;
  error?: string;
  secure?: boolean;
  /** Monospace digits, larger boxes. */
  size?: 'md' | 'lg';
}

/**
 * One hidden TextInput drives a row of boxes, which keeps paste, autofill and
 * the native numeric keyboard working exactly as users expect.
 */
export function CodeInput({
  length = 6,
  value,
  onChange,
  onComplete,
  autoFocus = true,
  error,
  secure = false,
  size = 'lg',
}: Props) {
  const inputRef = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(autoFocus);
  const digits = value.replace(/\D/g, '').slice(0, length).split('');

  useEffect(() => {
    if (value.replace(/\D/g, '').length === length) {
      onComplete?.(value);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, length]);

  const boxHeight = size === 'lg' ? 58 : 46;

  return (
    <View>
      <Pressable onPress={() => inputRef.current?.focus()} style={styles.row} accessibilityRole="none">
        {Array.from({ length }).map((_, index) => {
          const char = digits[index];
          const active = focused && index === Math.min(digits.length, length - 1);
          return (
            <View
              key={index}
              style={[
                styles.box,
                { height: boxHeight, borderColor: error ? colors.danger : active ? colors.primary : colors.border },
                char ? styles.boxFilled : null,
                active ? styles.boxActive : null,
              ]}
            >
              <AppText
                variant="h2"
                style={[styles.char, { fontSize: size === 'lg' ? 22 : 17 }]}
                color={colors.text}
              >
                {char ? (secure ? '•' : char) : ''}
              </AppText>
            </View>
          );
        })}
      </Pressable>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, length))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        autoFocus={autoFocus}
        maxLength={length}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.hiddenInput}
        caretHidden
        accessibilityLabel="Verification code"
      />
      {error ? (
        <AppText variant="caption" color={colors.danger} align="center" style={styles.error}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 9,
    justifyContent: 'center',
  },
  box: {
    flex: 1,
    maxWidth: 62,
    borderWidth: 1.5,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxFilled: {
    backgroundColor: colors.primaryFaint,
    borderColor: colors.primarySoft,
  },
  boxActive: {
    borderWidth: 2,
  },
  char: {
    fontFamily: fontFamily.extrabold,
    letterSpacing: 0,
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    height: 1,
    width: 1,
  },
  error: {
    marginTop: 10,
  },
});
