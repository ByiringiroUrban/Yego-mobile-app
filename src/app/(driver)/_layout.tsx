import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '@/constants/theme';

export default function DriverLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="driver/(tabs)" options={{ animation: 'fade' }} />
      <Stack.Screen name="driver/request" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
      <Stack.Screen name="driver/pickup" />
      <Stack.Screen name="driver/verify" />
      <Stack.Screen name="driver/trip" options={{ gestureEnabled: false }} />
      <Stack.Screen name="driver/complete" options={{ animation: 'fade', gestureEnabled: false }} />
      <Stack.Screen name="driver/registration" />
      <Stack.Screen name="driver/documents" />
      <Stack.Screen name="driver/vehicle" />
    </Stack>
  );
}
