import React, { useMemo, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight } from 'lucide-react-native';
import { colors, gradients, palette, radius, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/common/Logo';
import { OnboardingIllustration } from '@/components/onboarding/Illustration';
import { useAuthStore } from '@/store/auth/authStore';

interface Slide {
  key: 'book' | 'track' | 'secure';
  title: string;
  description: string;
  highlight: string;
}

const SLIDES: Slide[] = [
  {
    key: 'book',
    title: 'Book a ride\nin seconds',
    description: 'Moto or taxi, right where you are. Set your destination and see the fare before you confirm.',
    highlight: '4 vehicle categories',
  },
  {
    key: 'track',
    title: 'Track every\nturn in real time',
    description: 'Watch your driver approach on a live map, share your trip with family, and know exactly when you arrive.',
    highlight: 'Live driver tracking',
  },
  {
    key: 'secure',
    title: 'Safe rides,\nsimple payments',
    description: 'Verified drivers, trip codes on every ride, and payment with cash, MTN Mobile Money or Airtel Money.',
    highlight: 'Verified drivers',
  },
];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding);

  const isLast = index === SLIDES.length - 1;
  const dotState = useMemo(() => SLIDES.map((_, i) => i === index), [index]);

  const goToSlide = (next: number) => {
    scrollRef.current?.scrollTo({ x: next * width, animated: true });
    setIndex(next);
  };

  const goNext = () => {
    if (isLast) {
      completeOnboarding();
      router.push('/role');
      return;
    }
    goToSlide(index + 1);
  };

  const skip = () => {
    completeOnboarding();
    router.push('/role');
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    const clamped = Math.min(Math.max(nextIndex, 0), SLIDES.length - 1);
    if (clamped !== index) setIndex(clamped);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Logo size={34} wordmarkSize={22} />
        <Pressable onPress={skip} hitSlop={10} style={styles.skip}>
          <AppText variant="label" color={colors.primary}>
            Skip
          </AppText>
        </Pressable>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        onMomentumScrollEnd={onScroll}
        scrollEventThrottle={16}
        style={styles.flex}
      >
        {SLIDES.map((slide, i) => (
          <View
            key={slide.key}
            style={[styles.slide, { width }]}
            // Keeps slides laid out at full width so paging and scrollTo work.
            accessibilityLabel={`Slide ${i + 1} of ${SLIDES.length}`}
          >
            <View style={styles.illustrationWrap}>
              <OnboardingIllustration variant={slide.key} width={Math.min(width - 64, 320)} height={230} />
            </View>
            <View style={styles.copy}>
              <View style={styles.pill}>
                <AppText variant="overline" color={colors.primaryDark}>
                  {slide.highlight}
                </AppText>
              </View>
              <AppText variant="display">{slide.title}</AppText>
              <AppText variant="body" color={colors.textMuted} style={styles.description}>
                {slide.description}
              </AppText>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.dots}>
          {dotState.map((active, i) => (
            <Pressable
              key={i}
              onPress={() => goToSlide(i)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Go to slide ${i + 1}`}
              style={[styles.dot, active ? styles.dotActive : null]}
            />
          ))}
        </View>
        <Button
          label={isLast ? 'Get started' : 'Next'}
          onPress={goNext}
          icon={isLast ? undefined : ArrowRight}
          iconPosition="right"
        />
        {isLast ? (
          <Pressable onPress={() => router.push('/login')} hitSlop={8} style={styles.signIn}>
            <AppText variant="caption" color={colors.textMuted}>
              Already have an account? <AppText variant="bodyStrong" color={colors.primary}>Sign in</AppText>
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  skip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.full,
  },
  slide: {
    // Do not use flex here: it makes the slides shrink to one screen width,
    // so the carousel has nothing to scroll.
    flexShrink: 0,
    paddingHorizontal: spacing.xl,
  },
  illustrationWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
  copy: {
    gap: spacing.md,
  },
  pill: {
    alignSelf: 'flex-start',
    backgroundColor: palette.emerald100,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  description: {
    lineHeight: 23,
    maxWidth: 330,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginBottom: spacing.sm,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.borderStrong,
  },
  dotActive: {
    width: 22,
    backgroundColor: colors.primary,
  },
  signIn: {
    alignSelf: 'center',
    paddingVertical: spacing.xs,
  },
});
