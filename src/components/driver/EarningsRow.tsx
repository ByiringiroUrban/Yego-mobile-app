import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowUpRight } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import type { EarningsEntry } from '@/types';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { paymentLabel } from '@/constants/vehicles';
import { formatClock, formatCurrency, formatRelative } from '@/utils/format';

interface Props {
  entry: EarningsEntry;
  showNet?: boolean;
}

export function EarningsRow({ entry, showNet = true }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.icon}>
        <ArrowUpRight size={16} color={colors.primary} strokeWidth={2.4} />
      </View>
      <View style={styles.body}>
        <View style={styles.topRow}>
          <AppText variant="bodyStrong" numberOfLines={1} style={styles.flex}>
            {entry.passengerName}
          </AppText>
          <AppText variant="bodyStrong">{formatCurrency(showNet ? entry.net : entry.gross)}</AppText>
        </View>
        <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
          {entry.pickup} → {entry.destination}
        </AppText>
        <View style={styles.metaRow}>
          <AppText variant="caption" color={colors.textFaint}>
            {formatRelative(entry.date)} · {formatClock(entry.date)}
          </AppText>
          <Badge label={paymentLabel(entry.methodId)} tone="neutral" size="sm" />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  icon: {
    width: 34,
    height: 34,
    borderRadius: radius.xs,
    backgroundColor: colors.primaryFaint,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  body: {
    flex: 1,
    gap: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 3,
  },
});
