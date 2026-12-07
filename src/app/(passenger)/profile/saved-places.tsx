import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MapPin, Plus, Trash } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { ListItem } from '@/components/ui/ListItem';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import { Card } from '@/components/ui/Card';
import { usePassengerStore } from '@/store/passenger/passengerStore';
import { PLACES, searchPlaces } from '@/services/mock/places';
import type { Place } from '@/types';

export default function SavedPlacesScreen() {
  const savedPlaces = usePassengerStore((s) => s.savedPlaces);
  const addSavedPlace = usePassengerStore((s) => s.addSavedPlace);
  const removeSavedPlace = usePassengerStore((s) => s.removeSavedPlace);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Place | null>(null);
  const [error, setError] = useState<string | undefined>();

  const results = useMemo(() => (query ? searchPlaces(query, 5) : PLACES.slice(0, 6)), [query]);

  const save = () => {
    if (label.trim().length < 2) {
      setError('Give this place a short label.');
      return;
    }
    if (!selected) {
      setError('Choose a place from the list.');
      return;
    }
    addSavedPlace(label.trim(), selected);
    setSheetOpen(false);
    setLabel('');
    setQuery('');
    setSelected(null);
    setError(undefined);
  };

  return (
    <Screen edges={['top']} scroll>
      <ScreenHeader title="Saved places" />

      <AppText variant="body" color={colors.textMuted} style={styles.intro}>
        Saved places appear as shortcuts on your home screen for faster booking.
      </AppText>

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
                    onPress={() => removeSavedPlace(saved.id)}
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
            {results.map((place) => {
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
            })}
          </View>
        </View>
        <Button label="Save place" onPress={save} style={styles.sheetSave} />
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
