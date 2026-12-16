import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { ArrowDownRight, ArrowUpRight, Percent, Route, Timer, TrendingUp } from 'lucide-react-native';
import { colors, palette, radius, spacing } from '@/constants/theme';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { EarningsChart } from '@/components/driver/EarningsChart';
import { EarningsRow } from '@/components/driver/EarningsRow';
import { useDriverStore } from '@/store/driver/driverStore';
import { errorMessage } from '@/services/api/client';
import { driverApi } from '@/services/api/driver';
import { toEarningsEntry } from '@/services/api/mappers';
import { formatCurrency } from '@/utils/format';
import type { EarningsEntry, EarningsSummary } from '@/types';

const PERIODS = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
];

export default function DriverEarningsScreen() {
  const period = useDriverStore((s) => s.earningsPeriod);
  const setPeriod = useDriverStore((s) => s.setEarningsPeriod);

  const [summary, setSummary] = useState<EarningsSummary | null>(null);
  const [history, setHistory] = useState<EarningsEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    let cancelled = false;
    Promise.all([driverApi.earnings(period as EarningsSummary['period']), driverApi.trips()])
      .then(([earnings, trips]) => {
        if (cancelled) return;
        setSummary({
          period: earnings.period as EarningsSummary['period'],
          gross: earnings.gross,
          commission: earnings.commission,
          net: earnings.net,
          trips: earnings.trips,
          distanceKm: earnings.distanceKm,
          onlineHours: earnings.onlineHours,
          changePct: earnings.changePct,
          series: earnings.series,
        });
        const completed = trips.filter((ride) => ride.status === 'completed');
        setHistory(
          completed
            .map(toEarningsEntry)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, 8),
        );
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorMessage(err, 'Could not load your earnings. Try again.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [period]);

  const positive = (summary?.changePct ?? 0) >= 0;

  return (
    <Screen edges={['top']} scroll>
      <View style={styles.header}>
        <AppText variant="h1">Earnings</AppText>
        <AppText variant="body" color={colors.textMuted}>
          Your income after the 18% platform commission.
        </AppText>
      </View>

      <SegmentedControl
        options={PERIODS}
        value={period}
        onChange={(id) => {
          setError(undefined);
          setLoading(true);
          setPeriod(id as EarningsSummary['period']);
        }}
        style={styles.periods}
      />

      {error ? <AlertBanner tone="danger" message={error} style={styles.error} /> : null}

      {!summary && loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loading} />
      ) : null}

      {summary ? (
        <>
          <Card tone="dark" style={styles.summaryCard}>
            <View style={styles.summaryHead}>
              <AppText variant="overline" color={palette.emerald200}>
                Net earnings
              </AppText>
              <View style={[styles.change, positive ? styles.changeUp : styles.changeDown]}>
                {positive ? (
                  <ArrowUpRight size={13} color={colors.successSoft} strokeWidth={2.6} />
                ) : (
                  <ArrowDownRight size={13} color={colors.dangerSoft} strokeWidth={2.6} />
                )}
                <AppText variant="caption" color={colors.textOnPrimary}>
                  {Math.abs(summary.changePct).toFixed(1)}%
                </AppText>
              </View>
            </View>
            <AppText variant="display" color={colors.textOnPrimary} style={styles.summaryAmount}>
              {formatCurrency(summary.net)}
            </AppText>
            <AppText variant="caption" color={palette.emerald300}>
              from {formatCurrency(summary.gross)} gross · {summary.trips} trips
            </AppText>
          </Card>

          <Card style={styles.chartCard}>
            <View style={styles.cardHead}>
              <AppText variant="h3">Activity</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {period === 'today' ? 'By hour' : period === 'week' ? 'By day' : 'By week'}
              </AppText>
            </View>
            <EarningsChart series={summary.series} />
          </Card>

          <View style={styles.miniGrid}>
            <MiniStat icon={Route} label="Distance" value={`${summary.distanceKm.toFixed(0)} km`} />
            <MiniStat icon={Timer} label="Online" value={`${summary.onlineHours} h`} />
            <MiniStat icon={TrendingUp} label="Trips" value={`${summary.trips}`} />
          </View>

          <Card style={styles.commissionCard}>
            <View style={styles.cardHead}>
              <View style={styles.commissionTitle}>
                <Percent size={15} color={colors.primary} strokeWidth={2.3} />
                <AppText variant="h3">Commission</AppText>
              </View>
              <AppText variant="caption" color={colors.textMuted}>
                18% of gross
              </AppText>
            </View>
            <Row label="Gross fares" value={formatCurrency(summary.gross)} />
            <Row label="Genda commission" value={`- ${formatCurrency(summary.commission)}`} muted />
            <View style={styles.divider} />
            <Row label="Net earnings" value={formatCurrency(summary.net)} strong />
            <AppText variant="caption" color={colors.textFaint} style={styles.payoutNote}>
              Payouts settle weekly to your MTN Mobile Money wallet ••• 4821.
            </AppText>
          </Card>

          <View style={styles.historyHead}>
            <AppText variant="h3">History</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Latest 8 trips
            </AppText>
          </View>
          <View style={styles.history}>
            {history.length === 0 ? (
              <AppText variant="body" color={colors.textMuted}>
                No completed trips yet. They will appear here after your first ride.
              </AppText>
            ) : (
              history.map((entry) => <EarningsRow key={entry.id} entry={entry} />)
            )}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

function MiniStat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Route;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.miniStat}>
      <Icon size={15} color={colors.primary} strokeWidth={2.3} />
      <AppText variant="bodyStrong">{value}</AppText>
      <AppText variant="caption" color={colors.textMuted}>
        {label}
      </AppText>
    </View>
  );
}

function Row({ label, value, muted, strong }: { label: string; value: string; muted?: boolean; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <AppText variant="body" color={colors.textMuted}>
        {label}
      </AppText>
      <AppText
        variant={strong ? 'h3' : 'bodyStrong'}
        color={muted ? colors.textMuted : strong ? colors.primaryDark : colors.text}
      >
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  periods: {
    marginTop: spacing.lg,
  },
  error: {
    marginTop: spacing.lg,
  },
  loading: {
    marginTop: spacing.xxl,
  },
  summaryCard: {
    marginTop: spacing.lg,
    gap: 2,
  },
  summaryHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  change: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  changeUp: {
    backgroundColor: 'rgba(23, 145, 95, 0.32)',
  },
  changeDown: {
    backgroundColor: 'rgba(210, 69, 63, 0.32)',
  },
  summaryAmount: {
    fontSize: 34,
    lineHeight: 40,
    marginTop: spacing.xs,
  },
  chartCard: {
    marginTop: spacing.md,
    gap: spacing.md,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  miniGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  miniStat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 2,
    alignItems: 'center',
  },
  commissionCard: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  commissionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  },
  payoutNote: {
    marginTop: spacing.xs,
  },
  historyHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: spacing.xs,
  },
  history: {
    paddingBottom: spacing.huge + 60,
  },
});
