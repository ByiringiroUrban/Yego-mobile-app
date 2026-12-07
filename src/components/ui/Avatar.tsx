import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius } from '@/constants/theme';
import { AppText } from './AppText';

interface Props {
  initials: string;
  color?: string;
  size?: number;
  ring?: boolean;
  online?: boolean;
  /** Rounded-square avatar, used for vehicles. */
  rounded?: boolean;
}

export function Avatar({ initials, color = colors.primary, size = 44, ring = false, online = false, rounded = false }: Props) {
  return (
    <View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          borderRadius: rounded ? size * 0.28 : radius.full,
          backgroundColor: color,
        },
        ring ? { borderWidth: 2.5, borderColor: colors.surface } : null,
      ]}
    >
      <AppText
        variant="h3"
        style={{ color: colors.textOnPrimary, fontSize: size * 0.36, letterSpacing: 0 }}
      >
        {initials}
      </AppText>
      {online ? (
        <View
          style={[
            styles.statusDot,
            {
              width: size * 0.26,
              height: size * 0.26,
              borderRadius: radius.full,
              borderWidth: Math.max(2, size * 0.05),
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    backgroundColor: colors.success,
    borderColor: colors.surface,
  },
});
