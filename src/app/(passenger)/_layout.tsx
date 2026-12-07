import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '@/constants/theme';

export default function PassengerLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
      <Stack.Screen name="search" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="booking" />
      <Stack.Screen name="finding" options={{ animation: 'fade', gestureEnabled: false }} />
      <Stack.Screen name="driver-assigned" options={{ animation: 'fade' }} />
      <Stack.Screen name="active-ride" options={{ animation: 'fade' }} />
      <Stack.Screen name="payment" />
      <Stack.Screen name="trip-complete" options={{ animation: 'fade', gestureEnabled: false }} />
      <Stack.Screen name="ride/[id]" />
      <Stack.Screen name="profile/edit" />
      <Stack.Screen name="profile/saved-places" />
      <Stack.Screen name="profile/payments" />
      <Stack.Screen name="profile/settings" />
    </Stack>
  );
}
