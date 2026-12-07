import React from 'react';
import { Tabs } from 'expo-router';
import { Gauge, Route, UserRound, Wallet } from 'lucide-react-native';
import { AppTabBar } from '@/components/navigation/AppTabBar';

export default function DriverTabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <AppTabBar {...props} />}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Drive',
          tabBarIcon: ({ color, size }) => <Gauge size={size} color={color} strokeWidth={2.2} />,
        }}
      />
      <Tabs.Screen
        name="earnings"
        options={{
          title: 'Earnings',
          tabBarIcon: ({ color, size }) => <Wallet size={size} color={color} strokeWidth={2.2} />,
        }}
      />
      <Tabs.Screen
        name="trips"
        options={{
          title: 'Trips',
          tabBarIcon: ({ color, size }) => <Route size={size} color={color} strokeWidth={2.2} />,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Account',
          tabBarIcon: ({ color, size }) => <UserRound size={size} color={color} strokeWidth={2.2} />,
        }}
      />
    </Tabs>
  );
}
