import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors, palette, radius, spacing } from '@/constants/theme';
import type { EarningsPoint } from '@/types';
import { AppText } from '@/components/ui/AppText';
import { formatCompactCurrency } from '@/utils/format';

interface Props {
  series: EarningsPoint[];
  height?: number;
  /** Highlights the bar at this index; defaults to the highest bar. */
  highlightIndex?: number;
}

export function EarningsChart({ series, height = 132, highlightIndex }: Props) {
  const max = Math.max(...series.map((point) => point.amount), 1);
  const peak = series.reduce((best, point, index) => (point.amount > series[best].amount ? index : best), 0);
  const activeIndex = highlightIndex ?? peak;

  return (
    <View>
      <View style={[styles.row, { height }]}>
        {series.map((point, index) => {
          const ratio = point.amount / max;
          const active = index === activeIndex;
          return (
            <View key={point.label} style={styles.column}>
              <View style={styles.barArea}>
                <Svg width="100%" height="100%">
                  <Defs>
                    <LinearGradient id={`bar${index}`} x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor={active ? colors.primary : palette.emerald200} />
                      <Stop offset="1" stopColor={active ? colors.primaryDark : palette.emerald100} />
                    </LinearGradient>
                  </Defs>
                  <Rect
                    x="22%"
                    y={`${(1 - Math.max(ratio, 0.04)) * 100}%`}
                    width="56%"
                    height={`${Math.max(ratio, 0.04) * 100}%`}
                    rx={5}
                    fill={`url(#bar${index})`}
                    opacity={point.amount === 0 ? 0.35 : 1}
                  />
                </Svg>
              </View>
              <AppText variant="caption" color={colors.textMuted} style={styles.label}>
                {point.label}
              </AppText>
            </View>
          );
        })}
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
          <AppText variant="caption" color={colors.textMuted}>
            Peak {series[peak].label} · {formatCompactCurrency(series[peak].amount)} RWF
          </AppText>
        </View>
        <AppText variant="caption" color={colors.textFaint}>
          {series.reduce((sum, point) => sum + point.trips, 0)} trips
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  column: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
    gap: 6,
  },
  barArea: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  label: {
    textAlign: 'center',
    fontSize: 10,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
