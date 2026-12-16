import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Route } from 'lucide-react-native';
import { colors, spacing } from '@/constants/theme';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { EarningsRow } from '@/components/driver/EarningsRow';
import { errorMessage } from '@/services/api/client';
import { driverApi } from '@/services/api/driver';
import { toEarningsEntry } from '@/services/api/mappers';
import { formatCurrency } from '@/utils/format';
import type { EarningsEntry } from '@/types';

export default function DriverTripsScreen() {
  const [trips, setTrips] = useState<EarningsEntry[]>([]);
  const [totalKm, setTotalKm] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    let cancelled = false;
    driverApi
      .trips()
      .then((rides) => {
        if (cancelled) return;
        const completed = rides.filter((ride) => ride.status === 'completed');
        setTrips(
          completed
            .map(toEarningsEntry)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
        );
        setTotalKm(Math.round(completed.reduce((sum, ride) => sum + ride.distanceKm, 0) * 10) / 10);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorMessage(err, 'Could not load your trips. Try again.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const totalNet = trips.reduce((sum, entry) => sum + entry.net, 0);

  return (
    <Screen edges={['top']} scroll>
      <View style={styles.header}>
        <AppText variant="h1">Trips</AppText>
        <AppText variant="body" color={colors.textMuted}>
          Every completed trip and what it earned you.
        </AppText>
      </View>

      {error ? <AlertBanner tone="danger" message={error} style={styles.error} /> : null}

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

      {loading && trips.length === 0 ? (
        <ActivityIndicator color={colors.primary} style={styles.loading} />
      ) : trips.length === 0 ? (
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
  error: {
    marginTop: spacing.lg,
  },
  loading: {
    marginTop: spacing.xxl,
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
