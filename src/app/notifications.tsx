import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Bell, CircleCheck, CreditCard, Megaphone, Sparkles } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { usePassengerStore, unreadNotificationCount } from '@/store/passenger/passengerStore';
import { formatRelative } from '@/utils/format';
import type { NotificationItem } from '@/types';

const ICONS = {
  ride: Bell,
  payment: CreditCard,
  promo: Megaphone,
  system: Sparkles,
} as const;

export default function NotificationsScreen() {
  const notifications = usePassengerStore((s) => s.notifications);
  const markRead = usePassengerStore((s) => s.markNotificationRead);
  const markAllRead = usePassengerStore((s) => s.markAllNotificationsRead);
  const unread = unreadNotificationCount(notifications);

  return (
    <Screen edges={['top']} scroll>
      <ScreenHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} unread` : 'You are all caught up'}
        right={
          unread > 0 ? (
            <Pressable onPress={markAllRead} hitSlop={8}>
              <AppText variant="label" color={colors.primary}>
                Mark all read
              </AppText>
            </Pressable>
          ) : null
        }
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={CircleCheck}
          title="Nothing here yet"
          message="Ride updates, receipts and offers will appear here."
        />
      ) : (
        <View style={styles.list}>
          {notifications.map((item) => (
            <NotificationRow key={item.id} item={item} onPress={() => markRead(item.id)} />
          ))}
        </View>
      )}

      <Pressable onPress={() => router.push('/profile/settings')} style={styles.footer} hitSlop={6}>
        <AppText variant="caption" color={colors.primary}>
          Manage notification settings
        </AppText>
      </Pressable>
    </Screen>
  );
}

function NotificationRow({ item, onPress }: { item: NotificationItem; onPress: () => void }) {
  const Icon = ICONS[item.type];
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !item.read ? styles.rowUnread : null,
        pressed ? styles.pressed : null,
      ]}
      accessibilityRole="button"
    >
      <View style={[styles.icon, !item.read ? styles.iconUnread : null]}>
        <Icon size={17} color={item.read ? colors.textMuted : colors.primary} strokeWidth={2.1} />
      </View>
      <View style={styles.flex}>
        <View style={styles.titleRow}>
          <AppText variant="bodyStrong" numberOfLines={1} style={styles.flex}>
            {item.title}
          </AppText>
          <AppText variant="caption" color={colors.textFaint}>
            {formatRelative(item.createdAt)}
          </AppText>
        </View>
        <AppText variant="caption" color={colors.textMuted} numberOfLines={2}>
          {item.body}
        </AppText>
      </View>
      {!item.read ? <View style={styles.unreadDot} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  list: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowUnread: {
    borderColor: colors.primarySoft,
    backgroundColor: colors.primaryFaint,
  },
  pressed: {
    opacity: 0.85,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconUnread: {
    backgroundColor: colors.surface,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 2,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
    marginTop: 6,
  },
  footer: {
    alignSelf: 'center',
    paddingVertical: spacing.xl,
  },
});
