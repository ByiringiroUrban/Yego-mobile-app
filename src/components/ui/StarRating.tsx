import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Star } from 'lucide-react-native';
import { colors, spacing } from '@/constants/theme';
import { AppText } from './AppText';

interface Props {
  value: number;
  onChange?: (value: number) => void;
  size?: number;
  /** Renders a numeric value next to the stars. */
  showValue?: boolean;
  label?: string;
  gap?: number;
}

const CAPTIONS = ['', 'Poor', 'Below expectations', 'Okay', 'Good', 'Excellent'];

export function StarRating({ value, onChange, size = 18, showValue = false, label, gap = 2 }: Props) {
  const interactive = Boolean(onChange);

  return (
    <View style={styles.wrapper}>
      <View style={[styles.row, { gap }]}>
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.round(value);
          const content = (
            <Star
              size={size}
              color={filled ? colors.accent : colors.borderStrong}
              fill={filled ? colors.accent : 'transparent'}
              strokeWidth={2}
            />
          );
          if (!interactive) return <View key={star}>{content}</View>;
          return (
            <Pressable
              key={star}
              accessibilityRole="button"
              accessibilityLabel={`${star} star${star > 1 ? 's' : ''}`}
              hitSlop={6}
              onPress={() => onChange?.(star)}
              style={({ pressed }) => (pressed ? styles.pressed : undefined)}
            >
              {content}
            </Pressable>
          );
        })}
      </View>
      {showValue ? (
        <AppText variant="label" color={colors.textSoft} style={styles.value}>
          {value.toFixed(1)}
        </AppText>
      ) : null}
      {label ? (
        <AppText variant="caption" color={colors.textMuted} style={styles.value}>
          {label}
        </AppText>
      ) : null}
      {interactive && value > 0 && !label ? (
        <AppText variant="caption" color={colors.textMuted} style={styles.value}>
          {CAPTIONS[Math.round(value)]}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  value: {
    marginLeft: 2,
  },
});
