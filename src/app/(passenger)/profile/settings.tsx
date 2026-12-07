import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Check, Globe } from 'lucide-react-native';
import { languages } from '@/constants/brand';
import { colors, radius, spacing } from '@/constants/theme';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { usePassengerStore } from '@/store/passenger/passengerStore';

const TOGGLES = [
  { key: 'pushRides', title: 'Ride updates', description: 'Driver arrival, trip start and receipts.' },
  { key: 'pushPromos', title: 'Offers and promotions', description: 'Occasional discounts on rides.' },
  { key: 'emailReceipts', title: 'Email receipts', description: 'Send a receipt after every completed trip.' },
  { key: 'shareTripWithContacts', title: 'Trip sharing', description: 'Quickly share live trips with trusted contacts.' },
] as const;

export default function SettingsScreen() {
  const settings = usePassengerStore((s) => s.settings);
  const updateSettings = usePassengerStore((s) => s.updateSettings);
  const [languageFlash, setLanguageFlash] = useState<string | undefined>();

  return (
    <Screen edges={['top']} scroll>
      <ScreenHeader title="Language & notifications" />

      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Globe size={16} color={colors.primary} strokeWidth={2.3} />
          <AppText variant="h3">Language</AppText>
        </View>
        <Card padding={0} style={styles.card}>
          <View style={styles.cardInner}>
            {languages.map((language, index) => {
              const active = settings.language === language.code;
              return (
                <Pressable
                  key={language.code}
                  onPress={() => {
                    updateSettings({ language: language.code });
                    setLanguageFlash(`${language.label} selected.`);
                  }}
                  style={[styles.languageRow, index < languages.length - 1 ? styles.divider : null]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                >
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong">{language.label}</AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      {language.native}
                    </AppText>
                  </View>
                  {active ? <Check size={18} color={colors.primary} strokeWidth={2.6} /> : null}
                </Pressable>
              );
            })}
          </View>
        </Card>
        {languageFlash ? (
          <AlertBanner
            tone="info"
            message={`${languageFlash} Kinyarwanda, French and Swahili copy ship with the next release; this preview stays in English.`}
            style={styles.flash}
          />
        ) : null}
      </View>

      <View style={styles.section}>
        <AppText variant="h3">Notifications</AppText>
        <Card padding={0} style={styles.card}>
          <View style={styles.cardInner}>
            {TOGGLES.map((toggle, index) => (
              <View
                key={toggle.key}
                style={[styles.toggleRow, index < TOGGLES.length - 1 ? styles.divider : null]}
              >
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{toggle.title}</AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {toggle.description}
                  </AppText>
                </View>
                <Switch
                  value={settings[toggle.key]}
                  onValueChange={(value) => updateSettings({ [toggle.key]: value })}
                  trackColor={{ false: colors.borderStrong, true: colors.primaryLight }}
                  thumbColor={colors.surface}
                  ios_backgroundColor={colors.borderStrong}
                />
              </View>
            ))}
          </View>
        </Card>
      </View>

      <AlertBanner
        tone="info"
        message="In this preview, notifications are shown in-app only. Push delivery is connected with the backend."
        style={styles.bottomBanner}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  section: {
    marginTop: spacing.sm,
    gap: spacing.md,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  card: {
    borderRadius: radius.lg,
  },
  cardInner: {
    paddingHorizontal: spacing.md,
  },
  languageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  flash: {
    marginTop: spacing.xs,
  },
  bottomBanner: {
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
  },
});
