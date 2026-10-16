import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect } from 'expo-router';
import { onAuthStateChanged, User } from 'firebase/auth';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { auth } from '../firebaseConfig';

export default function IndexDispatcher() {
  const [isReady, setIsReady]                       = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding]   = useState(false);
  const [user, setUser]                             = useState<User | null>(null);

  useEffect(() => {
    let authResolved      = false;
    let storageResolved   = false;
    let resolvedUser: User | null = null;
    let resolvedOnboarding        = false;

    // Вызываем setIsReady только когда ОБА источника ответили
    const tryFinish = () => {
      if (authResolved && storageResolved) {
        setUser(resolvedUser);
        setHasSeenOnboarding(resolvedOnboarding);
        setIsReady(true);
      }
    };

    // Firebase auth listener
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      resolvedUser = currentUser;
      authResolved = true;
      tryFinish();
    });

    // AsyncStorage check
    AsyncStorage.getItem('@has_seen_onboarding')
      .then((value) => {
        resolvedOnboarding = value === 'true';
      })
      .catch(() => {
        resolvedOnboarding = false;
      })
      .finally(() => {
        storageResolved = true;
        tryFinish();
      });

    return unsubscribe;
  }, []);

  // Спиннер пока не готовы оба источника
  if (!isReady) {
    return (
      <View style={{
        flex: 1,
        backgroundColor: '#0D2B2B',
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <ActivityIndicator size="large" color="#C9A84C" />
      </View>
    );
  }

  // Первый запуск → онбординг
  if (!hasSeenOnboarding) {
    return <Redirect href={"/screens/onboarding" as any} />;
  }

  // Авторизован → в приложение
  if (user) {
    return <Redirect href={"/(tabs)" as any} />;
  }

  // Не авторизован → экран входа
  return <Redirect href={"/screens/auth" as any} />;
}