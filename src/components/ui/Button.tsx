import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, radius, shadows, spacing } from '@/constants/theme';
import { AppText } from './AppText';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'accent';
export type ButtonSize = 'sm' | 'md' | 'lg';

export type IconComponent = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

interface Props {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconComponent;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Small helper line rendered under the label. */
  caption?: string;
  testID?: string;
}

const heights: Record<ButtonSize, number> = { sm: 40, md: 50, lg: 56 };
const fontSizes: Record<ButtonSize, number> = { sm: 13, md: 15, lg: 16 };

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon: Icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  fullWidth = true,
  style,
  caption,
  testID,
}: Props) {
  const isDisabled = disabled || loading;
  const tone = toneFor(variant);

  const content = (
    <View style={styles.contentRow}>
      {loading ? (
        <ActivityIndicator size="small" color={tone.text} />
      ) : (
        <>
          {Icon && iconPosition === 'left' ? (
            <Icon size={size === 'sm' ? 16 : 19} color={tone.text} strokeWidth={2.2} />
          ) : null}
          <View style={styles.labelGroup}>
            <AppText
              variant="h3"
              style={[styles.label, { color: tone.text, fontSize: fontSizes[size] }]}
              numberOfLines={1}
            >
              {label}
            </AppText>
            {caption ? (
              <AppText variant="caption" style={{ color: tone.text, opacity: 0.75 }} numberOfLines={1}>
                {caption}
              </AppText>
            ) : null}
          </View>
          {Icon && iconPosition === 'right' ? (
            <Icon size={size === 'sm' ? 16 : 19} color={tone.text} strokeWidth={2.2} />
          ) : null}
        </>
      )}
    </View>
  );

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={isDisabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.base,
        { height: heights[size] },
        fullWidth ? styles.fullWidth : null,
        tone.container,
        variant === 'primary' ? shadows.pill : null,
        isDisabled ? styles.disabled : null,
        pressed && !isDisabled ? styles.pressed : null,
        style,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient
          colors={gradients.brand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: radius.lg }]}
        />
      ) : null}
      {content}
    </Pressable>
  );
}

function toneFor(variant: ButtonVariant) {
  switch (variant) {
    case 'primary':
      return { text: colors.textOnPrimary, container: { backgroundColor: colors.primary } };
    case 'accent':
      return { text: colors.primaryDeep, container: { backgroundColor: colors.accent } };
    case 'secondary':
      return { text: colors.primary, container: { backgroundColor: colors.primarySoft } };
    case 'outline':
      return {
        text: colors.text,
        container: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.borderStrong },
      };
    case 'ghost':
      return { text: colors.textSoft, container: { backgroundColor: 'transparent' } };
    case 'danger':
      return { text: colors.danger, container: { backgroundColor: colors.dangerSoft } };
    default:
      return { text: colors.text, container: {} };
  }
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    overflow: 'hidden',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  labelGroup: {
    alignItems: 'center',
  },
  label: {
    letterSpacing: 0.1,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
});
