import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '@/constants/brand';
import { colors, gradients, palette, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { Logo } from '@/components/common/Logo';
import { useAuthStore } from '@/store/auth/authStore';

const MIN_SPLASH_MS = 1500;

export default function SplashScreen() {
  const insets = useSafeAreaInsets();
  const hasOnboarded = useAuthStore((s) => s.hasOnboarded);
  const session = useAuthStore((s) => s.session);
  const hydrating = useAuthStore((s) => s.hydrating);

  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.86)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(logoOpacity, { toValue: 1, duration: 520, useNativeDriver: true }),
      Animated.spring(logoScale, { toValue: 1, friction: 7, tension: 70, useNativeDriver: true }),
      Animated.timing(progress, {
        toValue: 1,
        duration: MIN_SPLASH_MS - 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.sequence([
        Animated.delay(420),
        Animated.timing(contentOpacity, { toValue: 1, duration: 480, useNativeDriver: true }),
      ]),
    ]).start();
  }, [contentOpacity, logoOpacity, logoScale, progress]);

  useEffect(() => {
    if (hydrating) return;
    const timer = setTimeout(() => {
      if (!hasOnboarded) {
        router.replace('/welcome');
        return;
      }
      if (session) {
        router.replace(session.role === 'driver' ? '/driver' : '/home');
        return;
      }
      router.replace('/login');
    }, MIN_SPLASH_MS);
    return () => clearTimeout(timer);
  }, [hasOnboarded, hydrating, session]);

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.splash} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />

      {/* Soft topographic rings for depth */}
      <View style={[styles.ring, styles.ringLarge]} />
      <View style={[styles.ring, styles.ringSmall]} />

      <Animated.View
        style={[styles.center, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}
      >
        <Logo size={78} showWordmark={false} />
        <View style={styles.wordmarkRow}>
          <AppText variant="display" color={colors.textOnPrimary} style={styles.wordmark}>
            genda
          </AppText>
          <View style={styles.dot} />
        </View>
        <Animated.View style={{ opacity: contentOpacity }}>
          <AppText variant="label" color={palette.emerald200} style={styles.tagline}>
            {brand.tagline}
          </AppText>
        </Animated.View>
      </Animated.View>

      <Animated.View style={[styles.footer, { opacity: contentOpacity, paddingBottom: insets.bottom + 26 }]}>
        <View style={styles.track}>
          <Animated.View
            style={[
              styles.fill,
              {
                width: progress.interpolate({ inputRange: [0, 1], outputRange: ['8%', '100%'] }),
              },
            ]}
          />
        </View>
        <AppText variant="caption" color={palette.emerald300} style={styles.footerText}>
          Preparing your city · {brand.city}, Rwanda
        </AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.emerald900,
  },
  ring: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(169, 220, 208, 0.14)',
    borderRadius: 999,
  },
  ringLarge: {
    width: 520,
    height: 520,
    top: -180,
    right: -190,
  },
  ringSmall: {
    width: 300,
    height: 300,
    bottom: -80,
    left: -110,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: spacing.md,
  },
  wordmark: {
    fontSize: 46,
    lineHeight: 52,
    letterSpacing: -2.2,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.accent,
    marginTop: 10,
    marginLeft: 4,
  },
  tagline: {
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    fontSize: 10.5,
  },
  footer: {
    paddingHorizontal: spacing.huge,
    alignItems: 'center',
    gap: spacing.md,
  },
  track: {
    width: 132,
    height: 3,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  fill: {
    height: 3,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  footerText: {
    letterSpacing: 0.3,
  },
});
