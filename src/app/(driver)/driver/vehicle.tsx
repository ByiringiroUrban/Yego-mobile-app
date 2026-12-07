import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { BadgeCheck, CarFront } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { VEHICLE_CATEGORIES, VEHICLE_CATEGORY_MAP } from '@/constants/vehicles';
import type { VehicleCategoryId } from '@/types';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import { VehicleGlyph } from '@/components/common/VehicleIcon';
import { useAuthStore } from '@/store/auth/authStore';

export default function DriverVehicleScreen() {
  const driver = useAuthStore((s) => s.driver);
  const updateDriver = useAuthStore((s) => s.updateDriver);

  const [make, setMake] = useState(driver.vehicle.make);
  const [model, setModel] = useState(driver.vehicle.model);
  const [plate, setPlate] = useState(driver.vehicle.plate);
  const [year, setYear] = useState(String(driver.vehicle.year));
  const [color, setColor] = useState(driver.vehicle.color);
  const [categoryId, setCategoryId] = useState<VehicleCategoryId>(driver.vehicle.categoryId);
  const [error, setError] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);

  const category = VEHICLE_CATEGORY_MAP[categoryId];

  const save = () => {
    if (!make.trim() || !model.trim()) {
      setError('Make and model are required.');
      return;
    }
    if (plate.replace(/\s/g, '').length < 5) {
      setError('Enter a valid registration plate.');
      return;
    }
    if (!/^\d{4}$/.test(year)) {
      setError('Use a 4-digit year.');
      return;
    }
    setError(undefined);
    updateDriver({
      vehicle: {
        ...driver.vehicle,
        make: make.trim(),
        model: model.trim(),
        plate: plate.toUpperCase().trim(),
        year: Number(year),
        color: color.trim(),
        categoryId,
      },
    });
    setSaved(true);
    setTimeout(() => router.back(), 800);
  };

  return (
    <Screen edges={['top']} scroll avoidKeyboard>
      <ScreenHeader title="My vehicle" />

      <Card style={styles.hero} tone="muted">
        <View style={styles.heroRow}>
          <View style={[styles.heroIcon, { backgroundColor: `${category.accent}1A` }]}>
            <VehicleGlyph categoryId={categoryId} size={26} color={category.accent} />
          </View>
          <View style={styles.flex}>
            <AppText variant="h3">
              {make} {model}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {color} · {year} · {category.name}
            </AppText>
          </View>
          <Badge label={plate.toUpperCase()} tone="neutral" size="sm" icon={BadgeCheck} />
        </View>
      </Card>

      <View style={styles.form}>
        <TextField label="Make" value={make} onChangeText={setMake} autoCapitalize="words" />
        <TextField label="Model" value={model} onChangeText={setModel} autoCapitalize="words" />
        <TextField
          label="Registration plate"
          value={plate}
          onChangeText={setPlate}
          autoCapitalize="characters"
          error={error}
        />
        <View style={styles.twoCols}>
          <TextField
            label="Year"
            value={year}
            onChangeText={setYear}
            keyboardType="number-pad"
            containerStyle={styles.flex}
          />
          <TextField
            label="Colour"
            value={color}
            onChangeText={setColor}
            containerStyle={styles.flex}
          />
        </View>

        <View>
          <AppText variant="label" color={colors.textMuted} style={styles.categoryLabel}>
            Category
          </AppText>
          <View style={styles.categoryGrid}>
            {VEHICLE_CATEGORIES.map((option) => {
              const active = option.id === categoryId;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => setCategoryId(option.id)}
                  style={[styles.categoryChip, active ? styles.categoryChipActive : null]}
                >
                  <VehicleGlyph
                    categoryId={option.id}
                    size={15}
                    color={active ? colors.primaryDark : colors.textMuted}
                  />
                  <AppText variant="label" color={active ? colors.primaryDark : colors.textMuted}>
                    {option.name}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <AlertBanner
          tone="info"
          message="Changing your vehicle category may require a new inspection before you can accept trips in it."
        />
      </View>

      <Button
        label={saved ? 'Saved' : 'Save vehicle'}
        onPress={save}
        loading={saved}
        style={styles.save}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  hero: {
    marginTop: spacing.sm,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  heroIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  form: {
    marginTop: spacing.lg,
    gap: spacing.lg,
  },
  twoCols: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  categoryLabel: {
    marginBottom: 6,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
  },
  categoryChipActive: {
    backgroundColor: colors.primarySoft,
  },
  save: {
    marginTop: spacing.xl,
  },
});
