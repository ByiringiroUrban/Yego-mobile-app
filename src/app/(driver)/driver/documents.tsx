import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { BadgeCheck, FileText, ShieldCheck, Upload } from 'lucide-react-native';
import { colors, palette, radius, spacing } from '@/constants/theme';
import type { DriverDocument } from '@/types';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAuthStore } from '@/store/auth/authStore';

const STATUS: Record<
  DriverDocument['status'],
  { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' }
> = {
  verified: { label: 'Verified', tone: 'success' },
  pending: { label: 'In review', tone: 'warning' },
  expired: { label: 'Expired', tone: 'danger' },
  missing: { label: 'Missing', tone: 'neutral' },
};

export default function DriverDocumentsScreen() {
  const driver = useAuthStore((s) => s.driver);
  const updateDriver = useAuthStore((s) => s.updateDriver);
  const setVerificationStatus = useAuthStore((s) => s.setVerificationStatus);

  const [flash, setFlash] = useState<string | undefined>();

  const upload = (id: string, name: string) => {
    updateDriver({
      documents: driver.documents.map((doc) =>
        doc.id === id ? { ...doc, status: 'pending' as const, expiresOn: undefined } : doc,
      ),
    });
    setFlash(`${name} uploaded and sent for review.`);
  };

  const approveAll = () => {
    updateDriver({ documents: driver.documents.map((doc) => ({ ...doc, status: 'verified' as const })) });
    setVerificationStatus('verified');
    setFlash('All documents approved. Your account is verified.');
  };

  const verified = driver.documents.filter((doc) => doc.status === 'verified').length;

  return (
    <Screen edges={['top']} scroll>
      <ScreenHeader title="Documents" subtitle={`${verified} of ${driver.documents.length} verified`} />

      <Card tone={driver.verificationStatus === 'verified' ? 'primary' : 'muted'} style={styles.hero}>
        <View style={styles.heroRow}>
          <View style={styles.heroIcon}>
            <ShieldCheck
              size={20}
              color={driver.verificationStatus === 'verified' ? colors.primaryDark : colors.textMuted}
              strokeWidth={2.2}
            />
          </View>
          <View style={styles.flex}>
            <AppText variant="h3">
              {driver.verificationStatus === 'verified' ? 'Verified partner' : 'Verification in progress'}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {driver.verificationStatus === 'verified'
                ? 'You can accept trips across all zones in Kigali.'
                : 'Keep your documents current to stay eligible for trips.'}
            </AppText>
          </View>
          <Badge
            label={driver.verificationStatus === 'verified' ? 'Verified' : 'Pending'}
            tone={driver.verificationStatus === 'verified' ? 'success' : 'warning'}
            icon={BadgeCheck}
            size="sm"
          />
        </View>
      </Card>

      {flash ? <AlertBanner tone="success" message={flash} style={styles.flash} /> : null}

      <View style={styles.list}>
        {driver.documents.map((doc) => {
          const status = STATUS[doc.status];
          return (
            <Card key={doc.id} style={styles.docCard}>
              <View style={styles.docRow}>
                <View style={styles.docIcon}>
                  <FileText size={17} color={colors.primary} strokeWidth={2.1} />
                </View>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{doc.name}</AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {doc.description}
                  </AppText>
                  {doc.expiresOn ? (
                    <AppText variant="caption" color={colors.danger}>
                      Expired on {doc.expiresOn}
                    </AppText>
                  ) : null}
                </View>
                <Badge label={status.label} tone={status.tone} size="sm" />
              </View>
              {doc.status !== 'verified' ? (
                <Pressable
                  onPress={() => upload(doc.id, doc.name)}
                  style={styles.uploadRow}
                  accessibilityRole="button"
                >
                  <Upload size={14} color={colors.primary} strokeWidth={2.3} />
                  <AppText variant="label" color={colors.primary}>
                    {doc.status === 'pending' ? 'Replace file' : 'Upload document'}
                  </AppText>
                </Pressable>
              ) : null}
            </Card>
          );
        })}
      </View>

      <Card style={styles.previewCard} tone="accent">
        <AppText variant="label" color={colors.accentDark}>
          Preview control
        </AppText>
        <AppText variant="caption" color={colors.textSoft} style={styles.previewText}>
          Document review is simulated in this build. Approve everything to see the verified state and
          unlock the driver dashboard badges.
        </AppText>
        <Button
          label="Simulate approval"
          variant="outline"
          size="sm"
          onPress={approveAll}
          style={styles.previewButton}
        />
      </Card>

      <AlertBanner
        tone="info"
        message="In the live app, documents are captured with the camera and reviewed by the Genda compliance team."
        style={styles.info}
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
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flash: {
    marginTop: spacing.md,
  },
  list: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  docCard: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  docIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.xs,
    backgroundColor: colors.primaryFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingLeft: 48,
  },
  previewCard: {
    marginTop: spacing.xl,
    gap: spacing.xs,
  },
  previewText: {
    lineHeight: 18,
  },
  previewButton: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
  },
  info: {
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
});
