 import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0D2B2B',
          borderTopWidth: 0,
          height: Platform.OS === 'ios' ? 95 : 90, 
          paddingBottom: Platform.OS === 'ios' ? 35 : 30, 
          paddingTop: 12,
        },
        tabBarActiveTintColor: '#C9A84C',
        tabBarInactiveTintColor: '#94A3B8',
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      {/* 1. Слева */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Главная',
          tabBarIcon: ({ color }) => <Ionicons name="home" size={26} color={color} />
        }}
      />

      {/* 2. Посередине */}
      <Tabs.Screen
        name="translator"
        options={{
          title: 'Переводчик',
          tabBarIcon: ({ color }) => <Ionicons name="language" size={26} color={color} />
        }}
      />

      {/* 3. Справа */}
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Профиль',
          tabBarIcon: ({ color }) => <Ionicons name="person" size={26} color={color} />
        }}
      />
    </Tabs>
  );
}