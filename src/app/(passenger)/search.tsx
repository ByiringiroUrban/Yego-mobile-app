import React, { useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Briefcase,
  Building,
  House,
  Landmark,
  MapPin,
  Search,
  ShoppingBag,
  Store,
  Timer,
  X,
} from 'lucide-react-native';
import { colors, palette, radius, spacing } from '@/constants/theme';
import { VEHICLE_CATEGORY_MAP } from '@/constants/vehicles';
import { AppText } from '@/components/ui/AppText';
import { MapCanvas, type MapMarker } from '@/components/maps/MapCanvas';
import { POPULAR_PLACES, searchPlaces } from '@/services/mock/places';
import { usePassengerStore } from '@/store/passenger/passengerStore';
import { useDeviceLocation } from '@/hooks/useDeviceLocation';
import { distanceKm } from '@/utils/geo';
import { formatDistance } from '@/utils/format';
import type { Place } from '@/types';

const PLACE_ICONS: Record<Place['kind'], typeof MapPin> = {
  airport: Building,
  mall: ShoppingBag,
  market: Store,
  landmark: Landmark,
  office: Briefcase,
  residence: House,
  hospital: Building,
  bus: Building,
  leisure: Landmark,
};

function iconForPlace(kind: Place['kind']) {
  return PLACE_ICONS[kind] ?? MapPin;
}

export default function SearchScreen() {
  const params = useLocalSearchParams<{ field?: string; categoryId?: string }>();
  const field = params.field === 'pickup' ? 'pickup' : 'destination';
  const insets = useSafeAreaInsets();

  const draft = usePassengerStore((s) => s.draft);
  const setDraftPickup = usePassengerStore((s) => s.setDraftPickup);
  const setDraftDestination = usePassengerStore((s) => s.setDraftDestination);
  const addRecentSearch = usePassengerStore((s) => s.addRecentSearch);
  const savedPlaces = usePassengerStore((s) => s.savedPlaces);
  const recentSearches = usePassengerStore((s) => s.recentSearches);
  const { location } = useDeviceLocation();

  const [query, setQuery] = useState('');
  const inputRef = useRef<TextInputInstance>(null);

  const results = useMemo(() => (query.trim().length > 0 ? searchPlaces(query, 8) : []), [query]);

  const select = (place: Place) => {
    addRecentSearch(place);
    if (field === 'pickup') {
      setDraftPickup(place);
      router.back();
      return;
    }
    setDraftDestination(place);
    if (!draft.pickup) {
      setDraftPickup({
        id: 'place_current',
        name: 'Current location',
        address: location.label,
        area: location.area,
        latitude: location.latitude,
        longitude: location.longitude,
        kind: 'landmark',
      });
    }
    router.push('/booking');
  };

  const markers: MapMarker[] = [
    { id: 'user', kind: 'user', position: draft.pickup },
    ...(draft.destination ? [{ id: 'dest', kind: 'destination' as const, position: draft.destination }] : []),
  ];

  const categoryLabel = params.categoryId
    ? VEHICLE_CATEGORY_MAP[params.categoryId as keyof typeof VEHICLE_CATEGORY_MAP]?.name
    : undefined;

  return (
    <View style={styles.root}>
      <View style={styles.mapWrap}>
        <MapCanvas
          center={draft.pickup}
          fit={draft.destination ? [draft.pickup, draft.destination] : undefined}
          markers={markers}
          interactive={false}
          showLabels={false}
          style={StyleSheet.absoluteFill}
        />
        <Pressable
          onPress={() => router.back()}
          style={[styles.backButton, { top: insets.top + spacing.sm }]}
          accessibilityRole="button"
          accessibilityLabel="Close search"
        >
          <ArrowLeft size={20} color={colors.text} strokeWidth={2.2} />
        </Pressable>
      </View>

      <View style={styles.panel}>
        <View style={styles.inputRow}>
          <AppText variant="caption" color={colors.textMuted} style={styles.fieldLabel}>
            {field === 'pickup' ? 'Pickup point' : 'Destination'}
            {categoryLabel ? ` · ${categoryLabel}` : ''}
          </AppText>
          <View style={styles.inputWrap}>
            <Search size={18} color={colors.textMuted} strokeWidth={2.2} />
            <TextInput
              ref={inputRef}
              value={query}
              onChangeText={setQuery}
              placeholder={field === 'pickup' ? 'Search a pickup point' : 'Where are you going?'}
              placeholderTextColor={colors.textFaint}
              style={styles.input}
              autoFocus
              returnKeyType="search"
              selectionColor={colors.primary}
              accessibilityLabel={field === 'pickup' ? 'Pickup search' : 'Destination search'}
            />
            {query.length > 0 ? (
              <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search">
                <X size={16} color={colors.textMuted} strokeWidth={2.2} />
              </Pressable>
            ) : null}
          </View>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl }}
        >
          {query.trim().length > 0 ? (
            <View style={styles.section}>
              {results.length === 0 ? (
                <View style={styles.noResults}>
                  <AppText variant="bodyStrong">No places match “{query}”</AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    Try “Airport”, “Kimironko” or “CBD”.
                  </AppText>
                </View>
              ) : (
                results.map((place) => (
                  <PlaceRow
                    key={place.id}
                    place={place}
                    subtitle={`${place.address} · ${formatDistance(distanceKm(draft.pickup, place))}`}
                    onPress={() => select(place)}
                  />
                ))
              )}
            </View>
          ) : (
            <>
              <View style={styles.section}>
                <AppText variant="overline" color={colors.textMuted} style={styles.sectionTitle}>
                  Saved places
                </AppText>
                {savedPlaces.map((saved) => (
                  <PlaceRow
                    key={saved.id}
                    place={saved.place}
                    icon={saved.label === 'Home' ? House : saved.label === 'Work' ? Briefcase : MapPin}
                    title={saved.label}
                    subtitle={saved.place.name}
                    onPress={() => select(saved.place)}
                    trailing={<AppText variant="caption" color={colors.textFaint}>{formatDistance(distanceKm(draft.pickup, saved.place))}</AppText>}
                  />
                ))}
              </View>

              {recentSearches.length > 0 ? (
                <View style={styles.section}>
                  <AppText variant="overline" color={colors.textMuted} style={styles.sectionTitle}>
                    Recent
                  </AppText>
                  {recentSearches.map((place) => (
                    <PlaceRow
                      key={place.id}
                      place={place}
                      icon={Timer}
                      subtitle={place.area}
                      onPress={() => select(place)}
                    />
                  ))}
                </View>
              ) : null}

              <View style={styles.section}>
                <AppText variant="overline" color={colors.textMuted} style={styles.sectionTitle}>
                  Popular in Kigali
                </AppText>
                {POPULAR_PLACES.map((place) => (
                  <PlaceRow
                    key={place.id}
                    place={place}
                    subtitle={place.address}
                    onPress={() => select(place)}
                  />
                ))}
              </View>
            </>
          )}
        </ScrollView>

      </View>
    </View>
  );
}

function PlaceRow({
  place,
  title,
  subtitle,
  icon,
  onPress,
  trailing,
}: {
  place: Place;
  title?: string;
  subtitle?: string;
  icon?: typeof MapPin;
  onPress: () => void;
  trailing?: React.ReactNode;
}) {
  const Icon = icon ?? iconForPlace(place.kind);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? styles.rowPressed : null]}
      accessibilityRole="button"
    >
      <View style={styles.rowIcon}>
        <Icon size={17} color={colors.primary} strokeWidth={2.1} />
      </View>
      <View style={styles.rowText}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {title ?? place.name}
        </AppText>
        <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
          {subtitle ?? place.address}
        </AppText>
      </View>
      {trailing}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.mapBase,
  },
  mapWrap: {
    height: 190,
  },
  backButton: {
    position: 'absolute',
    left: spacing.lg,
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: {
    flex: 1,
    marginTop: -20,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xxxl,
    borderTopRightRadius: radius.xxxl,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  inputRow: {
    marginBottom: spacing.md,
  },
  fieldLabel: {
    marginBottom: 5,
    marginLeft: 2,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.primarySoft,
  },
  input: {
    flex: 1,
    fontFamily: 'Manrope_600SemiBold',
    fontSize: 15,
    color: colors.text,
    paddingVertical: 4,
  },
  section: {
    marginBottom: spacing.lg,
    gap: 2,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    paddingHorizontal: spacing.xs,
  },
  rowPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 1,
  },
  noResults: {
    paddingVertical: spacing.xl,
    gap: 4,
  },

});
