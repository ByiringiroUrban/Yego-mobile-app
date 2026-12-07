import React, { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import {
  ArrowUpRight,
  BadgeCheck,
  CarFront,
  FileText,
  Globe,
  IdCard,
  LifeBuoy,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  UserRound,
} from 'lucide-react-native';
import { colors, palette, radius, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ListItem } from '@/components/ui/ListItem';
import { Screen } from '@/components/ui/Screen';
import { useAuthStore } from '@/store/auth/authStore';
import { useDriverStore } from '@/store/driver/driverStore';
import { useRideStore } from '@/store/ride/rideStore';

const STATUS_TONE = {
  verified: 'success',
  pending: 'warning',
  rejected: 'danger',
  unverified: 'neutral',
} as const;

export default function DriverAccountScreen() {
  const driver = useAuthStore((s) => s.driver);
  const selectRole = useAuthStore((s) => s.selectRole);
  const signOut = useAuthStore((s) => s.signOut);
  const setOnline = useDriverStore((s) => s.setOnline);
  const availability = useDriverStore((s) => s.availability);
  const setAvailability = useDriverStore((s) => s.setAvailability);
  const resetAll = useRideStore((s) => s.resetAll);

  const [availabilityOpen, setAvailabilityOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  return (
    <Screen edges={['top']} scroll>
      <View style={styles.header}>
        <AppText variant="h1">Driver account</AppText>
        <AppText variant="body" color={colors.textMuted}>
          Vehicle, documents and availability.
        </AppText>
      </View>

      <Card tone="dark" style={styles.profileCard}>
        <View style={styles.profileRow}>
          <Avatar initials={driver.initials} color={driver.avatarColor} size={62} ring />
          <View style={styles.flex}>
            <AppText variant="h2" color={colors.textOnPrimary} numberOfLines={1}>
              {driver.fullName}
            </AppText>
            <View style={styles.metaRow}>
              <Star size={13} color={colors.accent} fill={colors.accent} strokeWidth={0} />
              <AppText variant="caption" color={palette.emerald200}>
                {driver.rating.toFixed(2)} · {driver.totalTrips.toLocaleString()} trips
              </AppText>
            </View>
            <AppText variant="caption" color={palette.emerald300}>
              Partner since {driver.memberSince}
            </AppText>
          </View>
        </View>

        <View style={styles.badges}>
          <Badge
            label={driver.verificationStatus === 'verified' ? 'Verified driver' : 'Verification pending'}
            tone={driver.verificationStatus === 'verified' ? 'success' : 'warning'}
            icon={BadgeCheck}
            size="sm"
          />
          <Badge label={driver.vehicle.plate} tone="dark" size="sm" />
          <Badge label={driver.district} tone="dark" size="sm" />
        </View>
      </Card>

      <Card tone="primary" style={styles.switchCard} onPress={() => { selectRole('passenger'); router.replace('/home'); }}>
        <View style={styles.switchRow}>
          <View style={styles.switchIcon}>
            <UserRound size={19} color={colors.primaryDark} strokeWidth={2.1} />
          </View>
          <View style={styles.flex}>
            <AppText variant="bodyStrong">Switch to passenger mode</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Book a ride with the same account.
            </AppText>
          </View>
          <ArrowUpRight size={18} color={colors.primary} strokeWidth={2.2} />
        </View>
      </Card>

      <View style={styles.section}>
        <AppText variant="overline" color={colors.textMuted}>
          Vehicle & documents
        </AppText>
        <Card padding={0} style={styles.card}>
          <View style={styles.cardInner}>
            <ListItem
              icon={CarFront}
              title="My vehicle"
              subtitle={`${driver.vehicle.make} ${driver.vehicle.model} · ${driver.vehicle.plate}`}
              onPress={() => router.push('/driver/vehicle')}
              divider
            />
            <ListItem
              icon={FileText}
              title="Documents"
              subtitle={
                driver.documents.some((doc) => doc.status === 'expired')
                  ? 'One document needs attention'
                  : 'All documents in order'
              }
              onPress={() => router.push('/driver/documents')}
              divider
            />
            <ListItem
              icon={IdCard}
              title="Registration & verification"
              subtitle="Personal details, licence and onboarding"
              onPress={() => router.push('/driver/registration')}
              divider
            />
            <ListItem
              icon={SlidersHorizontal}
              title="Availability settings"
              subtitle={`Auto-accept ${availability.autoAccept ? 'on' : 'off'} · up to ${availability.maxPickupKm} km away`}
              onPress={() => setAvailabilityOpen(true)}
            />
          </View>
        </Card>
      </View>

      <View style={styles.section}>
        <AppText variant="overline" color={colors.textMuted}>
          Support
        </AppText>
        <Card padding={0} style={styles.card}>
          <View style={styles.cardInner}>
            <ListItem
              icon={LifeBuoy}
              title="Driver support"
              subtitle="FAQs and contact the driver team"
              onPress={() => router.push('/support')}
              divider
            />
            <ListItem
              icon={Globe}
              title="Language & notifications"
              subtitle="App preferences"
              onPress={() => router.push('/profile/settings')}
              divider
            />
            <ListItem
              icon={ShieldCheck}
              title="Terms & privacy"
              onPress={() => router.push({ pathname: '/legal', params: { doc: 'terms' } })}
            />
          </View>
        </Card>
      </View>

      <Button
        label="Log out"
        variant="outline"
        icon={LogOut}
        onPress={() => setLogoutOpen(true)}
        style={styles.logout}
      />

      <AppText variant="caption" color={colors.textFaint} align="center" style={styles.version}>
        Genda Driver preview 1.0.0 · Mock data only
      </AppText>

      <BottomSheet
        visible={availabilityOpen}
        onClose={() => setAvailabilityOpen(false)}
        title="Availability"
        subtitle="Control the requests you receive"
      >
        <View style={styles.sheetBody}>
          <View style={styles.toggleRow}>
            <View style={styles.flex}>
              <AppText variant="bodyStrong">Auto-accept trips</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                Accept matching requests without a countdown.
              </AppText>
            </View>
            <Switch
              value={availability.autoAccept}
              onValueChange={(value) => setAvailability({ autoAccept: value })}
              trackColor={{ false: colors.borderStrong, true: colors.primaryLight }}
              thumbColor={colors.surface}
            />
          </View>

          <View style={styles.toggleRow}>
            <View style={styles.flex}>
              <AppText variant="bodyStrong">Maximum pickup distance</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                Only offer trips closer than {availability.maxPickupKm} km.
              </AppText>
            </View>
            <View style={styles.stepper}>
              <Button
                label="−"
                variant="secondary"
                size="sm"
                fullWidth={false}
                onPress={() =>
                  setAvailability({ maxPickupKm: Math.max(2, availability.maxPickupKm - 1) })
                }
                style={styles.stepButton}
              />
              <AppText variant="bodyStrong">{availability.maxPickupKm}</AppText>
              <Button
                label="+"
                variant="secondary"
                size="sm"
                fullWidth={false}
                onPress={() =>
                  setAvailability({ maxPickupKm: Math.min(25, availability.maxPickupKm + 1) })
                }
                style={styles.stepButton}
              />
            </View>
          </View>

          <AppText variant="caption" color={colors.textMuted}>
            Vehicle category: {driver.vehicle.categoryId}. Change it in My vehicle.
          </AppText>
        </View>
        <Button label="Done" onPress={() => setAvailabilityOpen(false)} style={styles.sheetButton} />
      </BottomSheet>

      <BottomSheet
        visible={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        title="Log out of driver mode?"
        subtitle="You will go offline and stop receiving requests."
      >
        <Button
          label="Log out"
          variant="danger"
          onPress={() => {
            setLogoutOpen(false);
            setOnline(false);
            resetAll();
            signOut();
            router.replace('/login');
          }}
          style={styles.sheetButton}
        />
        <Button label="Stay online" variant="ghost" onPress={() => setLogoutOpen(false)} />
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  profileCard: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  switchCard: {
    marginTop: spacing.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  switchIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  card: {
    borderRadius: radius.lg,
  },
  cardInner: {
    paddingHorizontal: spacing.md,
  },
  logout: {
    marginTop: spacing.xl,
  },
  version: {
    marginTop: spacing.lg,
    marginBottom: spacing.huge + 60,
  },
  sheetBody: {
    gap: spacing.lg,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepButton: {
    width: 36,
    height: 36,
    paddingHorizontal: 0,
  },
  sheetButton: {
    marginTop: spacing.lg,
  },
});
