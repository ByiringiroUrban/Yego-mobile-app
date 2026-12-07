import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { colors, spacing } from '@/constants/theme';
import { AppText } from './AppText';
import { IconButton } from './IconButton';

interface Props {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
  style?: ViewStyle;
  transparent?: boolean;
  center?: boolean;
}

export function ScreenHeader({
  title,
  subtitle,
  showBack = true,
  onBack,
  right,
  style,
  transparent = false,
  center = false,
}: Props) {
  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <View
      style={[
        styles.header,
        transparent ? null : styles.solid,
        center ? styles.centered : null,
        style,
      ]}
    >
      <View style={styles.side}>
        {showBack ? (
          <IconButton icon={ArrowLeft} accessibilityLabel="Go back" onPress={handleBack} size={40} />
        ) : null}
      </View>
      <View style={[styles.titles, center ? styles.titlesCentered : null]}>
        {title ? (
          <AppText variant="h3" numberOfLines={1} align={center ? 'center' : 'left'}>
            {title}
          </AppText>
        ) : null}
        {subtitle ? (
          <AppText variant="caption" color={colors.textMuted} numberOfLines={1} align={center ? 'center' : 'left'}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <View style={[styles.side, styles.rightSide]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  solid: {
    backgroundColor: colors.background,
  },
  centered: {
    justifyContent: 'space-between',
  },
  side: {
    minWidth: 40,
    alignItems: 'flex-start',
  },
  rightSide: {
    alignItems: 'flex-end',
  },
  titles: {
    flex: 1,
    gap: 1,
  },
  titlesCentered: {
    alignItems: 'center',
  },
});
