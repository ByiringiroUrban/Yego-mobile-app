import React, { forwardRef, useState } from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
  type TextInputInstance,
} from 'react-native';
import { colors, fontFamily, radius, spacing } from '@/constants/theme';
import { AppText } from './AppText';
import type { IconComponent } from './Button';

interface Props extends Omit<TextInputProps, 'style'> {
  label?: string;
  hint?: string;
  error?: string;
  icon?: IconComponent;
  rightIcon?: IconComponent;
  onRightIconPress?: () => void;
  rightLabel?: string;
  onRightLabelPress?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
  /** Rendered inside the field, before the text (e.g. a prefix or picker). */
  prefix?: React.ReactNode;
  fieldStyle?: StyleProp<ViewStyle>;
}

export const TextField = forwardRef<TextInputInstance, Props>(function TextField(
  {
    label,
    hint,
    error,
    icon: Icon,
    rightIcon: RightIcon,
    onRightIconPress,
    rightLabel,
    onRightLabelPress,
    containerStyle,
    prefix,
    fieldStyle,
    onFocus,
    onBlur,
    multiline,
    ...rest
  },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused ? colors.primary : colors.border;

  return (
    <View style={containerStyle}>
      {label ? (
        <AppText variant="label" color={colors.textMuted} style={styles.label}>
          {label}
        </AppText>
      ) : null}
      <View
        style={[
          styles.field,
          { borderColor },
          multiline ? styles.fieldMultiline : null,
          focused ? styles.fieldFocused : null,
          fieldStyle,
        ]}
      >
        {Icon ? <Icon size={18} color={focused ? colors.primary : colors.textFaint} strokeWidth={2} /> : null}
        {prefix}
        <TextInput
          ref={ref}
          {...rest}
          multiline={multiline}
          placeholderTextColor={colors.textFaint}
          selectionColor={colors.primary}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            styles.input,
            multiline ? styles.inputMultiline : null,
            rest.editable === false ? { color: colors.textMuted } : null,
          ]}
        />
        {rightLabel ? (
          <Pressable onPress={onRightLabelPress} hitSlop={8}>
            <AppText variant="label" color={colors.primary}>
              {rightLabel}
            </AppText>
          </Pressable>
        ) : null}
        {RightIcon ? (
          <Pressable onPress={onRightIconPress} hitSlop={8} disabled={!onRightIconPress}>
            <RightIcon size={18} color={colors.textMuted} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" color={colors.danger} style={styles.helper}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color={colors.textFaint} style={styles.helper}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  label: {
    marginBottom: 6,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1.5,
    backgroundColor: colors.surface,
  },
  fieldFocused: {
    backgroundColor: colors.surface,
  },
  fieldMultiline: {
    alignItems: 'flex-start',
    paddingVertical: spacing.md,
    minHeight: 104,
  },
  input: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: 15,
    color: colors.text,
    paddingVertical: spacing.sm,
  },
  inputMultiline: {
    minHeight: 76,
    textAlignVertical: 'top',
  },
  helper: {
    marginTop: 5,
    marginLeft: 2,
  },
});
