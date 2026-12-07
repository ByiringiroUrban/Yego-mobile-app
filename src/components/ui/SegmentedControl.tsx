import React from 'react';
import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius, shadows, spacing } from '@/constants/theme';
import { AppText } from './AppText';

interface Option {
  id: string;
  label: string;
}

interface Props {
  options: Option[];
  value: string;
  onChange: (id: string) => void;
  style?: ViewStyle;
  compact?: boolean;
}

export function SegmentedControl({ options, value, onChange, style, compact = false }: Props) {
  return (
    <View style={[styles.track, compact ? styles.trackCompact : null, style]}>
      {options.map((option) => {
        const active = option.id === value;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.id)}
            style={[styles.segment, active ? styles.segmentActive : null]}
          >
            <AppText
              variant="label"
              color={active ? colors.text : colors.textMuted}
              numberOfLines={1}
              style={active ? styles.labelActive : undefined}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.full,
    padding: 4,
    gap: 2,
  },
  trackCompact: {
    padding: 3,
  },
  segment: {
    flex: 1,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
  },
  segmentActive: {
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  labelActive: {
    fontFamily: 'Manrope_700Bold',
  },
});
