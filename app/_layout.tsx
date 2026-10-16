import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { usePushNotifications } from '../hooks/use-push-notifications';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  usePushNotifications();

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <>
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="screens/onboarding"
          options={{ animation: 'fade' }}
        />
        <Stack.Screen
          name="screens/auth"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="screens/promo"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="screens/attractions"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="screens/phrasebook"
          options={{ animation: 'slide_from_bottom' }}
        />
      </Stack>
    </>
  );
}
