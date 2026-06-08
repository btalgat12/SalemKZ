import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, getDocs } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { db } from '../../firebaseConfig';

const CATEGORIES = [
  { id: 'all', title: 'Все услуги', icon: 'apps' },
  { id: 'stay', title: 'Ночлег', icon: 'bed' },
  { id: 'taxi', title: 'Джип-туры / Такси', icon: 'car-sport' },
  { id: 'food', title: 'Еда', icon: 'restaurant' },
];

interface ServiceItem {
  id: string;
  category: string;
  title: string;
  description: string;
  price: string;
  priceUnit: string;
  availableSpots: number;
  imageUrl: string;
  vendorPhone: string;
}

export default function ServicesScreen() {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState('all');
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'services'));
        const servicesList: ServiceItem[] = [];
        querySnapshot.forEach((doc) => {
          servicesList.push({ id: doc.id, ...doc.data() } as ServiceItem);
        });
        setServices(servicesList);
      } catch (error) {
        console.error("Ошибка при загрузке данных: ", error);
        Alert.alert("Ошибка", "Не удалось загрузить данные с сервера.");
      } finally {
        setLoading(false);
      }
    };
    fetchServices();
  }, []);

  const filteredServices = services.filter((item) => activeCategory === 'all' || item.category === activeCategory);

  const handleBookViaWhatsApp = async (service: ServiceItem) => {
    if (service.availableSpots === 0) return;
    const message = `Здравствуйте! Меня интересует: *${service.title}* (${service.price} ${service.priceUnit}). Подскажите, есть ли свободные места?`;
    const url = `whatsapp://send?phone=${service.vendorPhone}&text=${encodeURIComponent(message)}`;
    try {
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) await Linking.openURL(url);
      else Alert.alert('Ошибка', 'У вас не установлен WhatsApp.');
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось открыть приложение.');
    }
  };

  return (
    <View style={styles.mainWrapper}>
      <Image 
        source={require('../../assets/images/start-bg.png')} 
        style={styles.absoluteBg}
        resizeMode="cover"
      />
      <View style={styles.absoluteOverlay} />

      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Бронирование</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.filterContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity 
                key={cat.id} 
                style={[styles.filterBtn, activeCategory === cat.id && styles.filterBtnActive]}
                onPress={() => setActiveCategory(cat.id)}
              >
                <Ionicons name={cat.icon as any} size={18} color={activeCategory === cat.id ? '#0D2B2B' : '#94A3B8'} />
                <Text style={[styles.filterText, activeCategory === cat.id && styles.filterTextActive]}>{cat.title}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#C9A84C" />
            <Text style={styles.loadingText}>Загрузка предложений...</Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
            {filteredServices.length === 0 ? (
              <Text style={styles.emptyText}>Пока нет предложений в этой категории.</Text>
            ) : (
              filteredServices.map((item) => (
                <View key={item.id} style={styles.card}>
                  <View style={styles.imageContainer}>
                    <Image source={{ uri: item.imageUrl }} style={styles.cardImage} />
                    <View style={[styles.spotsBadge, { backgroundColor: item.availableSpots > 0 ? '#C9A84C' : '#EF4444' }]}>
                      <Ionicons name={item.availableSpots > 0 ? 'checkmark-circle' : 'close-circle'} size={14} color="#0D2B2B" />
                      <Text style={styles.spotsText}>{item.availableSpots > 0 ? `Осталось: ${item.availableSpots}` : 'Мест нет'}</Text>
                    </View>
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
                    <View style={styles.priceRow}>
                      <Text style={styles.price}>{item.price}</Text>
                      <Text style={styles.priceUnit}>{item.priceUnit}</Text>
                    </View>
                    <TouchableOpacity 
                      style={[styles.bookBtn, item.availableSpots === 0 && styles.bookBtnDisabled]}
                      onPress={() => handleBookViaWhatsApp(item)}
                      disabled={item.availableSpots === 0}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="logo-whatsapp" size={20} color="#0D2B2B" />
                      <Text style={styles.bookBtnText}>{item.availableSpots > 0 ? 'Забронировать' : 'Распродано'}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  mainWrapper: { flex: 1, backgroundColor: '#0D2B2B' },
  absoluteBg: { position: 'absolute', width: '100%', height: '100%' },
  absoluteOverlay: { position: 'absolute', width: '100%', height: '100%', backgroundColor: 'rgba(13, 43, 43, 0.85)' },
  container: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15 },
  backBtn: { padding: 8, backgroundColor: 'rgba(26, 63, 63, 0.8)', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF' },
  filterContainer: { height: 60, marginBottom: 10 },
  filterScroll: { paddingHorizontal: 20, alignItems: 'center', gap: 12 },
  filterBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(26, 63, 63, 0.7)', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)', gap: 8 },
  filterBtnActive: { backgroundColor: '#C9A84C', borderColor: '#C9A84C' },
  filterText: { color: '#94A3B8', fontSize: 15, fontWeight: '600' },
  filterTextActive: { color: '#0D2B2B', fontWeight: 'bold' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#94A3B8', marginTop: 16, fontSize: 16 },
  emptyText: { color: '#94A3B8', textAlign: 'center', marginTop: 40, fontSize: 16 },
  listContent: { padding: 20, paddingBottom: 40 },
  card: { backgroundColor: 'rgba(26, 63, 63, 0.7)', borderRadius: 24, marginBottom: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.2)' },
  imageContainer: { height: 200, width: '100%', position: 'relative' },
  cardImage: { width: '100%', height: '100%' },
  spotsBadge: { position: 'absolute', top: 16, left: 16, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, gap: 6 },
  spotsText: { color: '#0D2B2B', fontSize: 13, fontWeight: 'bold' },
  cardInfo: { padding: 20 },
  cardTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: 'bold', marginBottom: 8 },
  cardDesc: { color: '#E2E8F0', fontSize: 14, lineHeight: 20, marginBottom: 16 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 20, gap: 6 },
  price: { color: '#C9A84C', fontSize: 24, fontWeight: 'bold' },
  priceUnit: { color: '#94A3B8', fontSize: 14 },
  bookBtn: { backgroundColor: '#C9A84C', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderRadius: 16, gap: 10 },
  bookBtnDisabled: { backgroundColor: '#1A3F3F' },
  bookBtnText: { color: '#0D2B2B', fontSize: 16, fontWeight: 'bold' },
});