import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronDown, LifeBuoy, Mail, MessageCircle, Phone, ShieldCheck } from 'lucide-react-native';
import { brand } from '@/constants/brand';
import { colors, palette, radius, spacing } from '@/constants/theme';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { AppText } from '@/components/ui/AppText';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ListItem } from '@/components/ui/ListItem';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';

const FAQS = [
  {
    question: 'How is my fare calculated?',
    answer:
      'Every quote combines a base fare, a per-kilometre rate and a per-minute rate for the vehicle category you pick, plus a small service fee. You always see the total before you confirm.',
  },
  {
    question: 'What is the trip code for?',
    answer:
      'Each ride has a 4-digit trip start code. Your driver enters it before the trip begins, which proves the right passenger is in the right car.',
  },
  {
    question: 'Can I pay with Mobile Money?',
    answer:
      'Yes. MTN Mobile Money and Airtel Money are supported alongside cash. Payments in this preview build are simulated and no money is transferred.',
  },
  {
    question: 'How do I cancel a ride?',
    answer:
      'Open the ride screen and tap cancel. Cancelling before a driver is matched is always free. Repeated late cancellations may incur a fee once payments go live.',
  },
  {
    question: 'How do I become a driver?',
    answer:
      'Switch to driver mode from your account, complete registration with your national ID, licence and vehicle details, then submit for verification.',
  },
];

export default function SupportScreen() {
  const [open, setOpen] = useState<number | null>(0);
  const [contact, setContact] = useState<'call' | 'email' | null>(null);
  const [reported, setReported] = useState(false);

  return (
    <Screen edges={['top']} scroll>
      <ScreenHeader title="Help & support" />

      <Card tone="dark" style={styles.hero}>
        <LifeBuoy size={24} color={colors.textOnPrimary} strokeWidth={2} />
        <AppText variant="h2" color={colors.textOnPrimary}>
          We are here 24/7
        </AppText>
        <AppText variant="caption" color={palette.emerald200}>
          Average reply time under 4 minutes for safety-related issues.
        </AppText>
      </Card>

      <View style={styles.contactList}>
        <Card padding={0} style={styles.card}>
          <View style={styles.cardInner}>
            <ListItem
              icon={Phone}
              title="Call support"
              subtitle={brand.supportPhone}
              onPress={() => setContact('call')}
              divider
            />
            <ListItem
              icon={Mail}
              title="Email us"
              subtitle={brand.supportEmail}
              onPress={() => setContact('email')}
              divider
            />
            <ListItem
              icon={MessageCircle}
              title="Chat with an agent"
              subtitle="Simulated live chat in this preview"
              onPress={() => setContact('email')}
            />
          </View>
        </Card>
      </View>

      <AppText variant="h3" style={styles.faqTitle}>
        Frequently asked
      </AppText>
      <View style={styles.faqList}>
        {FAQS.map((faq, index) => {
          const expanded = open === index;
          return (
            <Pressable
              key={faq.question}
              onPress={() => setOpen(expanded ? null : index)}
              style={({ pressed }) => [styles.faq, pressed ? styles.pressed : null]}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
            >
              <View style={styles.faqHead}>
                <AppText variant="bodyStrong" style={styles.flex}>
                  {faq.question}
                </AppText>
                <ChevronDown
                  size={17}
                  color={colors.textMuted}
                  strokeWidth={2.3}
                  style={expanded ? styles.chevronOpen : undefined}
                />
              </View>
              {expanded ? (
                <AppText variant="caption" color={colors.textMuted} style={styles.answer}>
                  {faq.answer}
                </AppText>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <Card tone="muted" style={styles.safety}>
        <View style={styles.safetyHead}>
          <ShieldCheck size={16} color={colors.primary} strokeWidth={2.3} />
          <AppText variant="label">Safety first</AppText>
        </View>
        <AppText variant="caption" color={colors.textMuted} style={styles.safetyText}>
          If you ever feel unsafe during a trip, use the Safety button on the active ride screen to
          alert our team and share your live location.
        </AppText>
        <Button
          label={reported ? 'Report received' : 'Report a safety issue'}
          variant="outline"
          size="sm"
          onPress={() => setReported(true)}
          style={styles.report}
        />
      </Card>

      {reported ? (
        <AlertBanner
          tone="success"
          message="Thanks — your report was logged locally. A real agent would follow up by phone."
          style={styles.banner}
        />
      ) : null}

      <BottomSheet
        visible={contact !== null}
        onClose={() => setContact(null)}
        title={contact === 'call' ? 'Calling support' : 'New message'}
        subtitle={
          contact === 'call'
            ? 'Simulated call — no audio is connected'
            : 'Simulated email — nothing is sent'
        }
      >
        <AppText variant="body" color={colors.textMuted} style={styles.sheetText}>
          {contact === 'call'
            ? `In the live app this dials ${brand.supportPhone}. For this preview we show the simulated contact surface instead.`
            : `In the live app this opens a composer addressed to ${brand.supportEmail} with your ride details attached.`}
        </AppText>
        <View style={styles.sheetActions}>
          <Button label="Close" variant="secondary" onPress={() => setContact(null)} />
        </View>
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  hero: {
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  contactList: {
    marginTop: spacing.lg,
  },
  card: {
    borderRadius: radius.lg,
  },
  cardInner: {
    paddingHorizontal: spacing.md,
  },
  faqTitle: {
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  faqList: {
    gap: spacing.sm,
  },
  faq: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.9,
  },
  faqHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  chevronOpen: {
    transform: [{ rotate: '180deg' }],
  },
  answer: {
    marginTop: spacing.sm,
    lineHeight: 19,
  },
  safety: {
    marginTop: spacing.xl,
    gap: spacing.xs,
  },
  safetyHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  safetyText: {
    lineHeight: 19,
  },
  report: {
    marginTop: spacing.md,
    alignSelf: 'flex-start',
  },
  banner: {
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
  sheetText: {
    lineHeight: 21,
  },
  sheetActions: {
    marginTop: spacing.lg,
  },
});
