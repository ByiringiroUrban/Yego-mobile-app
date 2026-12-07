import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { brand, legal } from '@/constants/brand';
import { colors, radius, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';

const OPTIONS = [
  { id: 'terms', label: 'Terms of Service' },
  { id: 'privacy', label: 'Privacy Policy' },
];

export default function LegalScreen() {
  const params = useLocalSearchParams<{ doc?: string }>();
  const [doc, setDoc] = useState(params.doc === 'privacy' ? 'privacy' : 'terms');

  const sections = doc === 'privacy' ? legal.privacy : legal.terms;
  const updated = doc === 'privacy' ? legal.privacyUpdated : legal.termsUpdated;

  return (
    <Screen edges={['top']} scroll>
      <ScreenHeader title="Legal" subtitle={`Last updated ${updated}`} />

      <SegmentedControl options={OPTIONS} value={doc} onChange={setDoc} style={styles.switch} />

      <Card style={styles.introCard} tone="primary">
        <AppText variant="label" color={colors.primaryDark}>
          {brand.name} preview build
        </AppText>
        <AppText variant="caption" color={colors.textSoft} style={styles.introText}>
          {doc === 'privacy'
            ? 'This preview stores everything locally on your device. No account data is sent anywhere.'
            : 'These terms describe the intended service. Fares and payments in this build are simulated.'}
        </AppText>
      </Card>

      <View style={styles.sections}>
        {sections.map((section) => (
          <View key={section.heading} style={styles.section}>
            <AppText variant="h3">{section.heading}</AppText>
            <AppText variant="body" color={colors.textMuted} style={styles.body}>
              {section.body}
            </AppText>
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <AppText variant="caption" color={colors.textFaint} align="center">
          Questions? Write to {brand.supportEmail}
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  switch: {
    marginTop: spacing.sm,
  },
  introCard: {
    marginTop: spacing.lg,
    gap: 3,
  },
  introText: {
    lineHeight: 19,
  },
  sections: {
    marginTop: spacing.xl,
    gap: spacing.xl,
  },
  section: {
    gap: spacing.xs,
  },
  body: {
    lineHeight: 22,
  },
  footer: {
    marginTop: spacing.xxl,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderRadius: radius.sm,
  },
});
