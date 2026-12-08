import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BadgeCheck,
  CarFront,
  Check,
  CircleCheck,
  IdCard,
  UserRound,
} from 'lucide-react-native';
import { colors, palette, radius, spacing } from '@/constants/theme';
import { VEHICLE_CATEGORIES } from '@/constants/vehicles';
import type { VehicleCategoryId } from '@/types';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PhoneField } from '@/components/common/PhoneField';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import { useAuthStore } from '@/store/auth/authStore';
import { initialsOf } from '@/utils/format';

const STEPS = ['Personal', 'Licence', 'Vehicle', 'Review'];

export default function DriverRegistrationScreen() {
  const insets = useSafeAreaInsets();
  const driver = useAuthStore((s) => s.driver);
  const registerDriver = useAuthStore((s) => s.registerDriver);
  const updateDriver = useAuthStore((s) => s.updateDriver);

  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [fullName, setFullName] = useState(driver.fullName);
  const [dial, setDial] = useState('+250');
  const [phone, setPhone] = useState(driver.phone);
  const [email, setEmail] = useState(driver.email ?? '');
  const [nationalId, setNationalId] = useState(driver.nationalId);
  const [licenceNumber, setLicenceNumber] = useState(driver.licenceNumber);
  const [district, setDistrict] = useState(driver.district);
  const [vehicleMake, setVehicleMake] = useState(driver.vehicle.make);
  const [vehicleModel, setVehicleModel] = useState(driver.vehicle.model);
  const [vehiclePlate, setVehiclePlate] = useState(driver.vehicle.plate);
  const [vehicleYear, setVehicleYear] = useState(String(driver.vehicle.year));
  const [vehicleColor, setVehicleColor] = useState(driver.vehicle.color);
  const [categoryId, setCategoryId] = useState<VehicleCategoryId>(driver.vehicle.categoryId);
  const [confirmed, setConfirmed] = useState(false);

  const next = () => {
    const nextErrors: Record<string, string> = {};
    if (step === 0) {
      if (fullName.trim().length < 3) nextErrors.fullName = 'Enter your full legal name.';
      if (phone.replace(/\D/g, '').length < 8) nextErrors.phone = 'Enter a valid phone number.';
      if (nationalId.replace(/\D/g, '').length < 10) nextErrors.nationalId = 'Enter your 16-digit national ID.';
      if (!district.trim()) nextErrors.district = 'Enter your district.';
    }
    if (step === 1) {
      if (licenceNumber.trim().length < 5) nextErrors.licenceNumber = 'Enter your driving licence number.';
    }
    if (step === 2) {
      if (!vehicleMake.trim()) nextErrors.vehicleMake = 'Vehicle make is required.';
      if (!vehicleModel.trim()) nextErrors.vehicleModel = 'Vehicle model is required.';
      if (vehiclePlate.replace(/\s/g, '').length < 5) nextErrors.vehiclePlate = 'Enter the plate number.';
      if (!/^\d{4}$/.test(vehicleYear)) nextErrors.vehicleYear = 'Use a 4-digit year.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };

  const submit = () => {
    if (!confirmed) {
      setErrors({ confirmed: 'Confirm your details before submitting.' });
      return;
    }
    setErrors({});
    registerDriver({
      fullName,
      phone: `${dial} ${phone}`,
      email,
      nationalId,
      licenceNumber,
      district,
      vehicleMake,
      vehicleModel,
      vehiclePlate,
      vehicleYear,
      vehicleColor,
      categoryId,
    });
    updateDriver({
      documents: driver.documents.map((doc) => ({ ...doc, status: 'pending' as const })),
    });
    setDone(true);
  };

  if (done) {
    return (
      <Screen edges={['top']} scroll>
        <ScreenHeader title="Verification" showBack={false} />
        <View style={styles.doneBody}>
          <View style={styles.doneIcon}>
            <CircleCheck size={38} color={colors.success} strokeWidth={1.9} />
          </View>
          <AppText variant="h1" align="center">
            Application submitted
          </AppText>
          <AppText variant="body" color={colors.textMuted} align="center" style={styles.doneText}>
            Thanks {fullName.split(' ')[0]}. Our team reviews new driver partners within 24–48 hours.
          </AppText>

          <Card style={styles.timelineCard}>
            <TimelineRow label="Details received" detail="Personal, licence and vehicle" complete />
            <TimelineRow label="Document review" detail="National ID, licence, insurance" active />
            <TimelineRow label="Account activated" detail="You can go online and accept trips" />
          </Card>

          <Badge label="Verification pending" tone="warning" icon={BadgeCheck} />
        </View>
        <Button
          label="Go to dashboard"
          onPress={() => router.replace('/driver')}
          style={{ marginTop: spacing.xl, marginBottom: Math.max(insets.bottom, spacing.md) }}
        />
      </Screen>
    );
  }

  return (
    <Screen
      edges={['top']}
      scroll
      avoidKeyboard
      footer={
        <View style={styles.footerRow}>
          {step > 0 ? (
            <Button
              label="Back"
              variant="outline"
              onPress={() => setStep((current) => Math.max(0, current - 1))}
              style={styles.backButton}
            />
          ) : null}
          <Button
            label={step === STEPS.length - 1 ? 'Submit application' : 'Continue'}
            onPress={step === STEPS.length - 1 ? submit : next}
            style={styles.flex}
          />
        </View>
      }
    >
      <ScreenHeader title="Driver registration" subtitle={`Step ${step + 1} of ${STEPS.length}`} />

      <ProgressBar progress={(step + 1) / STEPS.length} height={5} style={styles.progress} />
      <View style={styles.stepRow}>
        {STEPS.map((label, index) => (
          <View key={label} style={styles.stepItem}>
            <View style={[styles.stepDot, index <= step ? styles.stepDotActive : null]}>
              <AppText variant="overline" color={index <= step ? colors.textOnPrimary : colors.textFaint}>
                {index + 1}
              </AppText>
            </View>
            <AppText variant="caption" color={index <= step ? colors.text : colors.textFaint} numberOfLines={1}>
              {label}
            </AppText>
          </View>
        ))}
      </View>

      {step === 0 ? (
        <View style={styles.form}>
          <View style={styles.avatarRow}>
            <Avatar initials={initialsOf(fullName || driver.fullName)} color={driver.avatarColor} size={58} />
            <View style={styles.flex}>
              <AppText variant="bodyStrong">Profile photo</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                Your initials avatar is used until photo upload is connected.
              </AppText>
            </View>
            <UserRound size={18} color={colors.textFaint} strokeWidth={2} />
          </View>
          <TextField
            label="Full name (as on your ID)"
            value={fullName}
            onChangeText={setFullName}
            error={errors.fullName}
            autoCapitalize="words"
          />
          <PhoneField
            value={phone}
            onChangeText={setPhone}
            dial={dial}
            onDialChange={setDial}
            error={errors.phone}
          />
          <TextField
            label="Email (optional)"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <TextField
            label="National ID number"
            value={nationalId}
            onChangeText={setNationalId}
            keyboardType="number-pad"
            error={errors.nationalId}
            icon={IdCard}
          />
          <TextField
            label="District"
            value={district}
            onChangeText={setDistrict}
            error={errors.district}
            placeholder="Gasabo, Kicukiro, Nyarugenge…"
          />
        </View>
      ) : null}

      {step === 1 ? (
        <View style={styles.form}>
          <Card tone="muted">
            <AppText variant="bodyStrong">Driving licence</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Category A for moto, category B for taxi. Your licence must be valid for the vehicle you
              register.
            </AppText>
          </Card>
          <TextField
            label="Licence number"
            value={licenceNumber}
            onChangeText={setLicenceNumber}
            error={errors.licenceNumber}
            placeholder="DL-0000-000"
            autoCapitalize="characters"
          />
          <TextField
            label="Licence photo"
            value="Not uploaded in this preview"
            editable={false}
            icon={IdCard}
            hint="Document uploads are simulated until storage is connected."
          />
        </View>
      ) : null}

      {step === 2 ? (
        <View style={styles.form}>
          <TextField
            label="Vehicle make"
            value={vehicleMake}
            onChangeText={setVehicleMake}
            error={errors.vehicleMake}
            placeholder="Toyota"
            autoCapitalize="words"
          />
          <TextField
            label="Vehicle model"
            value={vehicleModel}
            onChangeText={setVehicleModel}
            error={errors.vehicleModel}
            placeholder="RAV4"
            autoCapitalize="words"
          />
          <TextField
            label="Registration plate"
            value={vehiclePlate}
            onChangeText={setVehiclePlate}
            error={errors.vehiclePlate}
            placeholder="RAC 123 A"
            autoCapitalize="characters"
          />
          <View style={styles.twoCols}>
            <TextField
              label="Year"
              value={vehicleYear}
              onChangeText={setVehicleYear}
              error={errors.vehicleYear}
              keyboardType="number-pad"
              containerStyle={styles.flex}
            />
            <TextField
              label="Colour"
              value={vehicleColor}
              onChangeText={setVehicleColor}
              placeholder="White"
              containerStyle={styles.flex}
            />
          </View>

          <AppText variant="label" color={colors.textMuted}>
            Vehicle category
          </AppText>
          <View style={styles.categoryGrid}>
            {VEHICLE_CATEGORIES.map((category) => {
              const active = category.id === categoryId;
              return (
                <Pressable
                  key={category.id}
                  onPress={() => setCategoryId(category.id)}
                  style={[styles.categoryChip, active ? styles.categoryChipActive : null]}
                >
                  <AppText
                    variant="label"
                    color={active ? colors.primaryDark : colors.textMuted}
                    numberOfLines={1}
                  >
                    {category.name}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <Card tone="muted">
            <View style={styles.photoRow}>
              <CarFront size={18} color={colors.primary} strokeWidth={2.1} />
              <AppText variant="caption" color={colors.textMuted} style={styles.flex}>
                Vehicle photo and roadworthiness certificate are collected on the documents screen.
              </AppText>
            </View>
          </Card>
        </View>
      ) : null}

      {step === STEPS.length - 1 ? (
        <View style={styles.form}>
          <Card style={styles.reviewCard}>
            <ReviewRow label="Name" value={fullName} />
            <ReviewRow label="Phone" value={`${dial} ${phone}`} />
            <ReviewRow label="Email" value={email || 'Not provided'} />
            <ReviewRow label="National ID" value={nationalId} />
            <ReviewRow label="District" value={district} />
            <ReviewRow label="Licence" value={licenceNumber} />
            <ReviewRow label="Vehicle" value={`${vehicleMake} ${vehicleModel} · ${vehicleYear}`} />
            <ReviewRow label="Plate" value={vehiclePlate.toUpperCase()} />
            <ReviewRow
              label="Category"
              value={VEHICLE_CATEGORIES.find((option) => option.id === categoryId)?.name ?? categoryId}
            />
          </Card>

          <Pressable
            onPress={() => setConfirmed(!confirmed)}
            style={styles.confirmRow}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: confirmed }}
          >
            <View style={[styles.checkbox, confirmed ? styles.checkboxActive : null]}>
              {confirmed ? <Check size={13} color={colors.textOnPrimary} strokeWidth={3} /> : null}
            </View>
            <AppText variant="caption" color={colors.textMuted} style={styles.flex}>
              I confirm these details are accurate and that I hold a valid licence and insurance.
            </AppText>
          </Pressable>
          {errors.confirmed ? (
            <AppText variant="caption" color={colors.danger}>
              {errors.confirmed}
            </AppText>
          ) : null}
        </View>
      ) : null}

      <View style={{ height: insets.bottom }} />
    </Screen>
  );
}

function TimelineRow({
  label,
  detail,
  complete,
  active,
}: {
  label: string;
  detail: string;
  complete?: boolean;
  active?: boolean;
}) {
  return (
    <View style={styles.timelineRow}>
      <View style={[styles.timelineDot, complete ? styles.timelineDone : active ? styles.timelineActive : null]}>
        {complete ? <Check size={10} color={colors.textOnPrimary} strokeWidth={3} /> : null}
      </View>
      <View style={styles.flex}>
        <AppText variant="bodyStrong" color={active || complete ? colors.text : colors.textMuted}>
          {label}
        </AppText>
        <AppText variant="caption" color={colors.textMuted}>
          {detail}
        </AppText>
      </View>
    </View>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.reviewRow}>
      <AppText variant="caption" color={colors.textMuted}>
        {label}
      </AppText>
      <AppText variant="bodyStrong" numberOfLines={1} style={styles.reviewValue}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  progress: {
    marginTop: spacing.sm,
  },
  stepRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  stepItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: {
    backgroundColor: colors.primary,
  },
  form: {
    gap: spacing.lg,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  twoCols: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
  },
  categoryChipActive: {
    backgroundColor: colors.primarySoft,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  reviewCard: {
    gap: spacing.md,
  },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  reviewValue: {
    flex: 1,
    textAlign: 'right',
  },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: radius.xs - 2,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  footerRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  backButton: {
    flex: 0.6,
  },
  doneBody: {
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  doneIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  doneText: {
    maxWidth: 320,
  },
  timelineCard: {
    alignSelf: 'stretch',
    marginTop: spacing.lg,
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  timelineDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  timelineDone: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  timelineActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
});
