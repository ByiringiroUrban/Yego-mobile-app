import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { MapPin, Plus, Trash } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { AppText } from '@/components/ui/AppText';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { ListItem } from '@/components/ui/ListItem';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import { Card } from '@/components/ui/Card';
import { usePassengerStore } from '@/store/passenger/passengerStore';
import { placesApi } from '@/services/api/places';
import { toPlace } from '@/services/api/mappers';
import type { Place } from '@/types';

export default function SavedPlacesScreen() {
  const savedPlaces = usePassengerStore((s) => s.savedPlaces);
  const refreshSavedPlaces = usePassengerStore((s) => s.refreshSavedPlaces);
  const addSavedPlace = usePassengerStore((s) => s.addSavedPlace);
  const removeSavedPlace = usePassengerStore((s) => s.removeSavedPlace);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<{ query: string | null; places: Place[] }>({ query: null, places: [] });
  const [selected, setSelected] = useState<Place | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [banner, setBanner] = useState<string | undefined>();

  useEffect(() => {
    void refreshSavedPlaces();
  }, [refreshSavedPlaces]);

  const trimmedQuery = query.trim();

  useEffect(() => {
    let cancelled = false;
    placesApi
      .search(trimmedQuery, trimmedQuery ? 5 : 6)
      .then((rows) => {
        if (!cancelled) setFound({ query: trimmedQuery, places: rows.map(toPlace) });
      })
      .catch(() => {
        if (!cancelled) setFound({ query: trimmedQuery, places: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [trimmedQuery]);

  // While the server answers a new query, keep showing the spinner.
  const searching = found.query !== trimmedQuery;
  const results = searching ? [] : found.places;

  const save = async () => {
    if (label.trim().length < 2) {
      setError('Give this place a short label.');
      return;
    }
    if (!selected) {
      setError('Choose a place from the list.');
      return;
    }
    setSaving(true);
    setError(undefined);
    const result = await addSavedPlace(label.trim(), selected);
    setSaving(false);
    if (!result.ok) {
      setError(result.error ?? 'Could not save this place.');
      return;
    }
    setSheetOpen(false);
    setLabel('');
    setQuery('');
    setSelected(null);
    setError(undefined);
  };

  const remove = async (id: string, name: string) => {
    setBanner(undefined);
    const result = await removeSavedPlace(id);
    if (!result.ok) setBanner(result.error ?? `Could not remove ${name}.`);
  };

  return (
    <Screen edges={['top']} scroll>
      <ScreenHeader title="Saved places" />

      <AppText variant="body" color={colors.textMuted} style={styles.intro}>
        Saved places appear as shortcuts on your home screen for faster booking.
      </AppText>

      {banner ? <AlertBanner tone="danger" message={banner} style={styles.listCard} /> : null}

      <Card style={styles.listCard} padding={0}>
        <View style={styles.listInner}>
          {savedPlaces.length === 0 ? (
            <AppText variant="body" color={colors.textMuted} style={styles.empty}>
              No saved places yet.
            </AppText>
          ) : (
            savedPlaces.map((saved, index) => (
              <ListItem
                key={saved.id}
                icon={MapPin}
                title={saved.label}
                subtitle={`${saved.place.name} · ${saved.place.area}`}
                divider={index < savedPlaces.length - 1}
                showChevron={false}
                trailing={
                  <Pressable
                    onPress={() => void remove(saved.id, saved.label)}
                    hitSlop={10}
                    accessibilityLabel={`Remove ${saved.label}`}
                  >
                    <Trash size={17} color={colors.danger} strokeWidth={2.1} />
                  </Pressable>
                }
              />
            ))
          )}
        </View>
      </Card>

      <Button
        label="Add a place"
        icon={Plus}
        variant="outline"
        onPress={() => setSheetOpen(true)}
        style={styles.add}
      />

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Add a saved place"
        subtitle="Label it and pick the address"
      >
        <View style={styles.sheetBody}>
          <TextField
            label="Label"
            placeholder="Gym, School, Parents…"
            value={label}
            onChangeText={setLabel}
            error={error}
          />
          <TextField
            label="Search places"
            placeholder="e.g. Kimironko"
            value={query}
            onChangeText={setQuery}
            icon={MapPin}
          />
          <View style={styles.resultList}>
            {searching ? (
              <ActivityIndicator color={colors.primary} style={styles.searching} />
            ) : results.length === 0 ? (
              <AppText variant="caption" color={colors.textMuted} style={styles.noResults}>
                No places match that search.
              </AppText>
            ) : (
              results.map((place) => {
                const active = selected?.id === place.id;
                return (
                  <Pressable
                    key={place.id}
                    onPress={() => setSelected(place)}
                    style={[styles.resultRow, active ? styles.resultActive : null]}
                  >
                    <View style={styles.flex}>
                      <AppText variant="bodyStrong" numberOfLines={1}>
                        {place.name}
                      </AppText>
                      <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                        {place.address}
                      </AppText>
                    </View>
                    <View style={[styles.radio, active ? styles.radioActive : null]} />
                  </Pressable>
                );
              })
            )}
          </View>
        </View>
        <Button label="Save place" onPress={() => void save()} loading={saving} style={styles.sheetSave} />
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  intro: {
    marginTop: spacing.sm,
  },
  listCard: {
    marginTop: spacing.lg,
    borderRadius: radius.lg,
  },
  listInner: {
    paddingHorizontal: spacing.md,
  },
  empty: {
    padding: spacing.lg,
  },
  add: {
    marginTop: spacing.lg,
  },
  sheetBody: {
    gap: spacing.md,
  },
  resultList: {
    gap: spacing.xs,
    maxHeight: 240,
  },
  searching: {
    paddingVertical: spacing.lg,
  },
  noResults: {
    paddingVertical: spacing.md,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  resultActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryFaint,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  radioActive: {
    borderWidth: 5,
    borderColor: colors.primary,
  },
  sheetSave: {
    marginTop: spacing.lg,
  },
});
