import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { colors } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';

interface Props {
  size?: number;
  showWordmark?: boolean;
  wordmarkColor?: string;
  /** `tile` = rounded brand tile, `bare` = just the mark. */
  variant?: 'tile' | 'bare';
  wordmarkSize?: number;
  horizontal?: boolean;
}

/**
 * Original Genda identity: a rounded "G" drawn as a single route stroke,
 * with a warm amber terminus. No third-party marks are used.
 */
export function Logo({
  size = 56,
  showWordmark = true,
  wordmarkColor = colors.text,
  variant = 'tile',
  wordmarkSize,
  horizontal = true,
}: Props) {
  const mark = (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id="gendaMark" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#12836C" />
          <Stop offset="1" stopColor="#04352B" />
        </LinearGradient>
      </Defs>
      {variant === 'tile' ? <Rect width={64} height={64} rx={19} fill="url(#gendaMark)" /> : null}
      <Path
        d="M46.5 22.5A16.5 16.5 0 1 0 47 41.5V33.5H35.5"
        stroke={variant === 'tile' ? '#FFFFFF' : colors.primary}
        strokeWidth={6.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Rect x={43} y={29.5} width={7} height={7} rx={2} fill={colors.accent} />
    </Svg>
  );

  if (!showWordmark) return mark;

  const text = (
    <View style={styles.wordmark}>
      <AppText
        variant="h1"
        color={wordmarkColor}
        style={{ fontSize: wordmarkSize ?? size * 0.56, letterSpacing: -1.2 }}
      >
        genda
      </AppText>
      <View style={[styles.dot, { width: size * 0.11, height: size * 0.11, borderRadius: size }]} />
    </View>
  );

  return (
    <View style={[styles.row, horizontal ? styles.horizontal : styles.vertical]}>
      {mark}
      {text}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
  },
  horizontal: {
    flexDirection: 'row',
    gap: 9,
  },
  vertical: {
    flexDirection: 'column',
    gap: 12,
  },
  wordmark: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 3,
  },
  dot: {
    backgroundColor: colors.accent,
    marginTop: 6,
  },
});
