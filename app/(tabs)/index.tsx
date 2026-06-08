import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Image, Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function HomeScreen() {
  const router = useRouter();
  const [userName, setUserName] = useState('');

  // Этот хук срабатывает каждый раз, когда пользователь заходит на эту вкладку
  useFocusEffect(
    useCallback(() => {
      const fetchName = async () => {
        try {
          const storedName = await AsyncStorage.getItem('@user_first_name');
          if (storedName) {
            setUserName(storedName);
          }
        } catch (error) {
          console.error("Ошибка при получении имени:", error);
        }
      };
      fetchName();
    }, [])
  );

  return (
    <View style={styles.mainWrapper}>
      <Image 
        source={require('../../assets/images/start-bg.png')} 
        style={styles.absoluteBg}
        resizeMode="cover"
      />
      <View style={styles.absoluteOverlay} />

      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={true}>
          
          {/* Шапка с динамическим именем */}
          <View style={styles.header}>
            <Text style={styles.greeting}>
              {userName ? `Қош келдіңіз, ${userName}! 👋` : 'Қош келдіңіз! 👋'}
            </Text>
            <Text style={styles.subtitle}>Ваш персональный гид по Мангистау</Text>
          </View>

          {/* Экстренная помощь */}
          <TouchableOpacity style={styles.sosCard} activeOpacity={0.9} onPress={() => router.push('/screens/sos' as any)}>
            <View style={styles.sosIconContainer}><Ionicons name="warning" size={32} color="#FFFFFF" /></View>
            <View style={styles.sosTextContainer}>
              <Text style={styles.sosTitle}>Экстренная помощь (SOS)</Text>
              <Text style={styles.sosSubtitle}>Ваши координаты и вызов служб</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Меню путеводителя</Text>

          {/* Сетка модулей */}
          <View style={styles.grid}>
            <TouchableOpacity style={styles.gridItem} activeOpacity={0.8} onPress={() => router.push('/screens/attractions' as any)}>
              <View style={styles.iconBox}><Ionicons name="image" size={32} color="#C9A84C" /></View>
              <Text style={styles.itemTitle}>Интересные места</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.gridItem} activeOpacity={0.8} onPress={() => router.push('/screens/phrasebook' as any)}>
              <View style={styles.iconBox}><Ionicons name="chatbubbles" size={32} color="#C9A84C" /></View>
              <Text style={styles.itemTitle}>Разговорник</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.gridItem} activeOpacity={0.8} onPress={() => router.push('/screens/gov' as any)}>
              <View style={styles.iconBox}><Ionicons name="document-text" size={32} color="#C9A84C" /></View>
              <Text style={styles.itemTitle}>Законы и Право</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.gridItem} activeOpacity={0.8} onPress={() => router.push('/screens/maps' as any)}>
              <View style={styles.iconBox}><Ionicons name="map" size={32} color="#C9A84C" /></View>
              <Text style={styles.itemTitle}>Карта региона</Text>
            </TouchableOpacity>
          </View>

          {/* Широкие панели */}
          <TouchableOpacity style={styles.wideCard} activeOpacity={0.8} onPress={() => router.push('/screens/tips' as any)}>
            <View style={styles.wideIconBox}><Ionicons name="book" size={28} color="#C9A84C" /></View>
            <View style={styles.wideTextContainer}>
              <Text style={styles.wideTitle}>Советы и Энциклопедия</Text>
              <Text style={styles.wideSubtitle}>Подготовка авто, кухня, традиции</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.wideCard} activeOpacity={0.8} onPress={() => router.push('/screens/services' as any)}>
            <View style={styles.wideIconBox}><Ionicons name="storefront" size={28} color="#C9A84C" /></View>
            <View style={styles.wideTextContainer}>
              <Text style={styles.wideTitle}>Сервисы и Бронирование</Text>
              <Text style={styles.wideSubtitle}>Жилье, джип-туры, рестораны</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#94A3B8" />
          </TouchableOpacity>

      

        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  mainWrapper: { flex: 1, backgroundColor: '#0D2B2B' },
  absoluteBg: { position: 'absolute', width: '100%', height: '100%' },
  absoluteOverlay: { position: 'absolute', width: '100%', height: '100%', backgroundColor: 'rgba(13, 43, 43, 0.85)' },
  container: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  scrollContent: { padding: 20, paddingBottom: 120 }, 
  header: { marginBottom: 30, marginTop: 10 },
  greeting: { fontSize: 28, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#94A3B8' },
  sosCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EF4444', padding: 20, borderRadius: 20, marginBottom: 30, elevation: 5 },
  sosIconContainer: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255, 255, 255, 0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  sosTextContainer: { flex: 1 },
  sosTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', marginBottom: 4 },
  sosSubtitle: { color: 'rgba(255, 255, 255, 0.8)', fontSize: 14 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: '#C9A84C', marginBottom: 20, textTransform: 'uppercase', letterSpacing: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 15, marginBottom: 15 },
  gridItem: { width: '47%', backgroundColor: 'rgba(26, 63, 63, 0.7)', borderRadius: 20, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.2)' },
  iconBox: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(201, 168, 76, 0.15)', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  itemTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '600', textAlign: 'center' },
  wideCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(26, 63, 63, 0.7)', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.2)', marginBottom: 15 },
  wideIconBox: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(201, 168, 76, 0.15)', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  wideTextContainer: { flex: 1 },
  wideTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  wideSubtitle: { color: '#94A3B8', fontSize: 13 },
});