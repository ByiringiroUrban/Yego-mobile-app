import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Route } from 'lucide-react-native';
import { colors, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { EarningsRow } from '@/components/driver/EarningsRow';
import { useDriverStore } from '@/store/driver/driverStore';
import { MOCK_EARNINGS_HISTORY } from '@/services/mock/earnings';
import { formatCurrency } from '@/utils/format';

export default function DriverTripsScreen() {
  const session = useDriverStore((s) => s.session);

  const trips = useMemo(
    () =>
      [...session.entries, ...MOCK_EARNINGS_HISTORY].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      ),
    [session.entries],
  );

  const totalNet = trips.reduce((sum, entry) => sum + entry.net, 0);
  const totalKm = trips.length * 8.4;

  return (
    <Screen edges={['top']} scroll>
      <View style={styles.header}>
        <AppText variant="h1">Trips</AppText>
        <AppText variant="body" color={colors.textMuted}>
          Every completed trip and what it earned you.
        </AppText>
      </View>

      <Card style={styles.summary}>
        <View style={styles.summaryItem}>
          <AppText variant="h2">{trips.length}</AppText>
          <AppText variant="caption" color={colors.textMuted}>
            trips recorded
          </AppText>
        </View>
        <View style={styles.divider} />
        <View style={styles.summaryItem}>
          <AppText variant="h2">{formatCurrency(totalNet)}</AppText>
          <AppText variant="caption" color={colors.textMuted}>
            net earnings
          </AppText>
        </View>
        <View style={styles.divider} />
        <View style={styles.summaryItem}>
          <AppText variant="h2">{totalKm.toFixed(0)} km</AppText>
          <AppText variant="caption" color={colors.textMuted}>
            covered
          </AppText>
        </View>
      </Card>

      {trips.length === 0 ? (
        <EmptyState
          icon={Route}
          title="No trips yet"
          message="Go online and accept your first request — completed trips will appear here."
          actionLabel="Go to dashboard"
          onAction={() => router.push('/driver')}
        />
      ) : (
        <View style={styles.list}>
          {trips.map((entry) => (
            <EarningsRow key={entry.id} entry={entry} />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  summary: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  divider: {
    width: 1,
    height: 32,
    backgroundColor: colors.border,
  },
  list: {
    marginTop: spacing.lg,
    paddingBottom: spacing.huge + 60,
  },
});
