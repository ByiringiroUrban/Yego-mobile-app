import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '@/constants/theme';
import type { FareBreakdown } from '@/types';
import { AppText } from '@/components/ui/AppText';
import { formatCurrency } from '@/utils/format';

interface Props {
  fare: FareBreakdown;
  /** Shows the platform commission split for driver-facing summaries. */
  showEarnings?: boolean;
  totalLabel?: string;
}

export function FareSummary({ fare, showEarnings = false, totalLabel = 'Total' }: Props) {
  return (
    <View style={styles.wrapper}>
      <Row label="Base fare" value={formatCurrency(fare.base)} />
      <Row label="Distance" value={formatCurrency(fare.distance)} />
      <Row label="Time" value={formatCurrency(fare.time)} />
      <Row label="Service fee" value={formatCurrency(fare.booking)} />
      {fare.surge > 0 ? (
        <Row label={fare.surgeLabel ?? 'High demand'} value={formatCurrency(fare.surge)} tone="warning" />
      ) : null}
      {fare.discount > 0 ? (
        <Row label="Promo discount" value={`- ${formatCurrency(fare.discount)}`} tone="success" />
      ) : null}
      <View style={styles.divider} />
      <View style={styles.row}>
        <AppText variant="bodyStrong">{totalLabel}</AppText>
        <AppText variant="h3">{formatCurrency(fare.total)}</AppText>
      </View>
      {showEarnings ? (
        <>
          <Row label="Platform commission (18%)" value={`- ${formatCurrency(fare.commission)}`} />
          <View style={styles.row}>
            <AppText variant="bodyStrong" color={colors.primaryDark}>
              Your earnings
            </AppText>
            <AppText variant="h3" color={colors.primaryDark}>
              {formatCurrency(fare.driverEarnings)}
            </AppText>
          </View>
        </>
      ) : null}
    </View>
  );
}

function Row({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: 'default' | 'success' | 'warning';
}) {
  const color =
    tone === 'success' ? colors.success : tone === 'warning' ? colors.warning : colors.textMuted;
  return (
    <View style={styles.row}>
      <AppText variant="body" color={colors.textMuted}>
        {label}
      </AppText>
      <AppText variant="bodyStrong" color={tone === 'default' ? colors.text : color}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 2,
  },
});
