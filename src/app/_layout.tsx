import '@/features/location/backgroundLocationTask';

import { QueryClientProvider } from '@tanstack/react-query';
import { router, Stack, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { queryClient } from '@/services/queryClient';
import { useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const hydrate = useAppStore((s) => s.hydrate);
  const isHydrated = useAppStore((s) => s.isHydrated);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const segments = useSegments();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (isHydrated) {
      void SplashScreen.hideAsync();
    }
  }, [isHydrated]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }
    const onLoginScreen = segments[0] === 'login';
    if (!isAuthenticated && !onLoginScreen) {
      router.replace('/login');
    } else if (isAuthenticated && onLoginScreen) {
      router.replace('/(tabs)/index');
    }
  }, [isHydrated, isAuthenticated, segments]);

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <Stack screenOptions={{
          headerStyle: { backgroundColor: RideTheme.colors.background },
          headerTintColor: RideTheme.colors.primary,
          headerTitleStyle: { fontWeight: '800', color: RideTheme.colors.text },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: RideTheme.colors.background },
        }}
      >
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="trip/create" options={{ headerShown: false }} />
        <Stack.Screen name="trip/join" options={{ headerShown: false }} />
        <Stack.Screen name="trip/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="trip/navigate" options={{ headerShown: false }} />
        <Stack.Screen name="trip/crew" options={{ headerShown: false }} />
        <Stack.Screen name="trip/completed" options={{ headerShown: false }} />
      </Stack>
    </QueryClientProvider>
  );
}
