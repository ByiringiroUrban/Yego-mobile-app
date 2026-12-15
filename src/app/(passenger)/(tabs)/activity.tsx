import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Receipt } from 'lucide-react-native';
import { colors, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { RideRow } from '@/components/ride/RideRow';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useRideStore } from '@/store/ride/rideStore';

const FILTERS = [
  { id: 'all', label: 'All trips' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

export default function ActivityScreen() {
  const history = useRideStore((s) => s.history);
  const refreshHistory = useRideStore((s) => s.refreshHistory);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    void refreshHistory();
  }, [refreshHistory]);

  const rides = useMemo(() => {
    const sorted = [...history].sort(
      (a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime(),
    );
    if (filter === 'all') return sorted;
    if (filter === 'cancelled') return sorted.filter((ride) => ride.status === 'cancelled');
    return sorted.filter((ride) => ride.status === 'completed');
  }, [filter, history]);

  const completedCount = history.filter((ride) => ride.status === 'completed').length;

  return (
    <Screen edges={['top']} scroll>
      <View style={styles.header}>
        <AppText variant="h1">Your trips</AppText>
        <AppText variant="body" color={colors.textMuted}>
          {completedCount} completed rides with Genda
        </AppText>
      </View>

      <SegmentedControl options={FILTERS} value={filter} onChange={setFilter} style={styles.filters} />

      <View style={styles.list}>
        {rides.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No trips yet"
            message={
              filter === 'cancelled'
                ? 'You have not cancelled any rides. Nice.'
                : 'When you complete a ride it will appear here with the full receipt.'
            }
            actionLabel="Book a ride"
            onAction={() => router.push('/home')}
          />
        ) : (
          rides.map((ride) => (
            <RideRow key={ride.id} ride={ride} onPress={() => router.push(`/ride/${ride.id}`)} />
          ))
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  filters: {
    marginTop: spacing.lg,
  },
  list: {
    marginTop: spacing.lg,
    gap: spacing.sm,
    paddingBottom: spacing.huge + 60,
  },
});
