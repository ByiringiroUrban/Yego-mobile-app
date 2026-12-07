import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  ArrowUpRight,
  Bookmark,
  CarFront,
  ChevronRight,
  CreditCard,
  FileText,
  Globe,
  LifeBuoy,
  LogOut,
  Pencil,
  ShieldCheck,
  Star,
  UserRound,
} from 'lucide-react-native';
import { colors, palette, radius, shadows, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ListItem } from '@/components/ui/ListItem';
import { Screen } from '@/components/ui/Screen';
import { useAuthStore } from '@/store/auth/authStore';
import { usePassengerStore } from '@/store/passenger/passengerStore';
import { useRideStore } from '@/store/ride/rideStore';
import { useDriverStore } from '@/store/driver/driverStore';
import { formatCompactCurrency } from '@/utils/format';

const AVATAR_COLORS = ['#0C6B58', '#2F6FE0', '#6D45D9', '#DE9416', '#D2453F', '#17915F'];

export default function AccountScreen() {
  const passenger = useAuthStore((s) => s.passenger);
  const updatePassenger = useAuthStore((s) => s.updatePassenger);
  const selectRole = useAuthStore((s) => s.selectRole);
  const signOut = useAuthStore((s) => s.signOut);
  const history = useRideStore((s) => s.history);
  const resetAll = useRideStore((s) => s.resetAll);
  const setOnline = useDriverStore((s) => s.setOnline);
  const savedPlaces = usePassengerStore((s) => s.savedPlaces);
  const defaultPaymentMethodId = usePassengerStore((s) => s.defaultPaymentMethodId);

  const [avatarSheet, setAvatarSheet] = useState(false);
  const [signOutSheet, setSignOutSheet] = useState(false);

  const spent = history
    .filter((ride) => ride.status === 'completed')
    .reduce((sum, ride) => sum + ride.fare.total, 0);

  const switchToDriver = () => {
    selectRole('driver');
    router.replace('/driver');
  };

  return (
    <Screen edges={['top']} scroll>
      <View style={styles.header}>
        <AppText variant="h1">Account</AppText>
        <AppText variant="body" color={colors.textMuted}>
          Manage your profile, trips and preferences.
        </AppText>
      </View>

      <Card style={styles.profileCard} tone="dark">
        <View style={styles.profileRow}>
          <Pressable onPress={() => setAvatarSheet(true)} accessibilityLabel="Change profile picture">
            <Avatar initials={passenger.initials} color={passenger.avatarColor} size={64} ring />
            <View style={styles.editAvatar}>
              <Pencil size={11} color={colors.primaryDeep} strokeWidth={2.6} />
            </View>
          </Pressable>
          <View style={styles.flex}>
            <AppText variant="h2" color={colors.textOnPrimary} numberOfLines={1}>
              {passenger.fullName}
            </AppText>
            <View style={styles.ratingRow}>
              <Star size={13} color={colors.accent} fill={colors.accent} strokeWidth={0} />
              <AppText variant="caption" color={palette.emerald200}>
                {passenger.rating.toFixed(1)} · {passenger.totalTrips} trips
              </AppText>
            </View>
            <AppText variant="caption" color={palette.emerald300} style={styles.memberSince}>
              Member since {passenger.memberSince}
            </AppText>
          </View>
          <Pressable
            onPress={() => router.push('/profile/edit')}
            style={styles.editButton}
            accessibilityLabel="Edit profile"
          >
            <Pencil size={15} color={colors.textOnPrimary} strokeWidth={2.2} />
          </Pressable>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <AppText variant="h3" color={colors.textOnPrimary}>
              {formatCompactCurrency(spent)}
            </AppText>
            <AppText variant="caption" color={palette.emerald300}>
              RWF spent
            </AppText>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <AppText variant="h3" color={colors.textOnPrimary}>
              {savedPlaces.length}
            </AppText>
            <AppText variant="caption" color={palette.emerald300}>
              saved places
            </AppText>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <AppText variant="h3" color={colors.textOnPrimary}>
              {defaultPaymentMethodId === 'cash' ? 'Cash' : defaultPaymentMethodId === 'mtn_momo' ? 'MoMo' : 'Airtel'}
            </AppText>
            <AppText variant="caption" color={palette.emerald300}>
              payment
            </AppText>
          </View>
        </View>
      </Card>

      <Card style={styles.switchCard} tone="primary" onPress={switchToDriver}>
        <View style={styles.switchRow}>
          <View style={styles.switchIcon}>
            <CarFront size={20} color={colors.primaryDark} strokeWidth={2.1} />
          </View>
          <View style={styles.flex}>
            <AppText variant="bodyStrong">Switch to driver mode</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Go online, accept trips and follow your earnings.
            </AppText>
          </View>
          <ArrowUpRight size={18} color={colors.primary} strokeWidth={2.2} />
        </View>
      </Card>

      <View style={styles.section}>
        <AppText variant="overline" color={colors.textMuted}>
          Profile
        </AppText>
        <Card style={styles.menuCard} padding={0}>
          <View style={styles.menuInner}>
            <ListItem
              icon={UserRound}
              title="Personal information"
              subtitle="Name, phone number, email"
              onPress={() => router.push('/profile/edit')}
              divider
            />
            <ListItem
              icon={Bookmark}
              title="Saved places"
              subtitle={`${savedPlaces.length} places saved`}
              onPress={() => router.push('/profile/saved-places')}
              divider
            />
            <ListItem
              icon={CreditCard}
              title="Payment methods"
              subtitle="Cash, MTN Mobile Money, Airtel Money"
              onPress={() => router.push('/profile/payments')}
              divider
            />
            <ListItem
              icon={Globe}
              title="Language & notifications"
              subtitle="App preferences and alerts"
              onPress={() => router.push('/profile/settings')}
            />
          </View>
        </Card>
      </View>

      <View style={styles.section}>
        <AppText variant="overline" color={colors.textMuted}>
          Support
        </AppText>
        <Card style={styles.menuCard} padding={0}>
          <View style={styles.menuInner}>
            <ListItem
              icon={LifeBuoy}
              title="Help & support"
              subtitle="FAQs and contact the team"
              onPress={() => router.push('/support')}
              divider
            />
            <ListItem
              icon={FileText}
              title="Terms & conditions"
              onPress={() => router.push({ pathname: '/legal', params: { doc: 'terms' } })}
              divider
            />
            <ListItem
              icon={ShieldCheck}
              title="Privacy policy"
              onPress={() => router.push({ pathname: '/legal', params: { doc: 'privacy' } })}
            />
          </View>
        </Card>
      </View>

      <Button
        label="Log out"
        variant="outline"
        icon={LogOut}
        onPress={() => setSignOutSheet(true)}
        style={styles.logout}
      />

      <AppText variant="caption" color={colors.textFaint} align="center" style={styles.version}>
        Genda preview 1.0.0 · Mock data only
      </AppText>

      <BottomSheet
        visible={avatarSheet}
        onClose={() => setAvatarSheet(false)}
        title="Profile picture"
        subtitle="Pick an avatar colour for your initials"
      >
        <View style={styles.colorRow}>
          {AVATAR_COLORS.map((color) => (
            <Pressable
              key={color}
              onPress={() => {
                updatePassenger({ avatarColor: color });
                setAvatarSheet(false);
              }}
              style={[
                styles.colorSwatch,
                { backgroundColor: color },
                passenger.avatarColor === color ? styles.colorSwatchActive : null,
              ]}
              accessibilityLabel={`Use ${color} avatar`}
            />
          ))}
        </View>
        <AppText variant="caption" color={colors.textMuted} style={styles.colorHint}>
          Photo uploads arrive with the backend. For now your initials keep the profile recognisable.
        </AppText>
      </BottomSheet>

      <BottomSheet
        visible={signOutSheet}
        onClose={() => setSignOutSheet(false)}
        title="Log out of Genda?"
        subtitle="Your saved places and trip history stay on this device."
      >
        <Button
          label="Log out"
          variant="danger"
          onPress={() => {
            setSignOutSheet(false);
            setOnline(false);
            resetAll();
            signOut();
            router.replace('/login');
          }}
          style={styles.sheetButton}
        />
        <Button label="Stay signed in" variant="ghost" onPress={() => setSignOutSheet(false)} />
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
    gap: spacing.lg,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  editAvatar: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primaryDeep,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  memberSince: {
    marginTop: 2,
  },
  editButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: radius.md,
    paddingVertical: spacing.md,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255,255,255,0.14)',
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
  menuCard: {
    borderRadius: radius.lg,
    ...shadows.card,
  },
  menuInner: {
    paddingHorizontal: spacing.md,
  },
  logout: {
    marginTop: spacing.xl,
  },
  version: {
    marginTop: spacing.lg,
    marginBottom: spacing.huge + 60,
  },
  colorRow: {
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  colorSwatch: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  colorSwatchActive: {
    borderWidth: 3,
    borderColor: colors.accent,
  },
  colorHint: {
    marginTop: spacing.sm,
  },
  sheetButton: {
    marginTop: spacing.md,
  },
});
