import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Check, Users } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import type { VehicleCategory } from '@/types';
import { AppText } from '@/components/ui/AppText';
import { VehicleGlyph } from '@/components/common/VehicleIcon';
import { formatCurrency, formatEta } from '@/utils/format';

interface Props {
  category: VehicleCategory;
  fare: number;
  etaMin: number;
  selected: boolean;
  onPress: () => void;
}

export function VehicleOption({ category, fare, etaMin, selected, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        selected ? styles.cardSelected : null,
        pressed ? styles.pressed : null,
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: `${category.accent}18` }]}>
        <VehicleGlyph categoryId={category.id} size={26} color={category.accent} />
      </View>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <AppText variant="h3" numberOfLines={1}>
            {category.name}
          </AppText>
          <View style={styles.capacity}>
            <Users size={12} color={colors.textMuted} strokeWidth={2.2} />
            <AppText variant="caption" color={colors.textMuted}>
              {category.capacity}
            </AppText>
          </View>
        </View>
        <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
          {formatEta(etaMin)} away · {category.tagline}
        </AppText>
      </View>

      <View style={styles.priceBlock}>
        <AppText variant="h3">{formatCurrency(fare)}</AppText>
        <View style={[styles.radio, selected ? styles.radioActive : null]}>
          {selected ? <Check size={11} color={colors.textOnPrimary} strokeWidth={3} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryFaint,
  },
  pressed: {
    opacity: 0.96,
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  capacity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.full,
  },
  priceBlock: {
    alignItems: 'flex-end',
    gap: 5,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
});
