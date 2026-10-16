import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
// Добавлены query и where
import { collection, addDoc, getDocs, query, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { translate, type TranslationKey } from '../../constants/i18n';
import { auth, db } from '../../firebaseConfig';

// Импорт хранилища
import { useLanguageStore } from '../../store/languageStore';
import { useRegionStore } from '../../store/regionStore';

const CATEGORIES = [
  { id: 'all', titleKey: 'allServices', icon: 'apps' },
  { id: 'stay', titleKey: 'stay', icon: 'bed' },
  { id: 'taxi', titleKey: 'taxiTours', icon: 'car-sport' },
  { id: 'food', titleKey: 'food', icon: 'restaurant' },
  { id: 'guide', titleKey: 'guide', icon: 'map' },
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
  region: string; // Добавлено поле региона
  address?: string;
  coords?: {
    lat?: number;
    lon?: number;
  };
}

interface BookingItem {
  id: string;
  serviceTitle?: string;
  region?: string;
  status?: 'new' | 'processing' | 'confirmed' | 'cancelled';
  price?: string;
  priceUnit?: string;
  createdAt?: string;
}

export default function ServicesScreen() {
  const router = useRouter();
  const language = useLanguageStore((state) => state.language);
  const t = (key: TranslationKey, params?: Record<string, string | number>) => translate(key, language, params);
  const [activeCategory, setActiveCategory] = useState('all');
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingServiceId, setBookingServiceId] = useState<string | null>(null);

  // Получаем выбранный регион
  const { selectedRegion } = useRegionStore();

  useEffect(() => {
    const fetchServices = async () => {
      try {
        setLoading(true);
        // Запрос с фильтрацией по региону
        const q = query(
          collection(db, 'services'),
          where('region', '==', selectedRegion)
        );
        const querySnapshot = await getDocs(q);
        const servicesList: ServiceItem[] = [];
        querySnapshot.forEach((doc) => {
          servicesList.push({ id: doc.id, ...doc.data() } as ServiceItem);
        });
        setServices(servicesList);
      } catch (error) {
        console.error("Ошибка при загрузке данных: ", error);
        Alert.alert(translate('error', language), "Не удалось загрузить данные с сервера.");
      } finally {
        setLoading(false);
      }
    };
    fetchServices();
  }, [selectedRegion, language]); // Обновляем при смене региона

  const fetchBookings = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setBookings([]);
      return;
    }

    setBookingsLoading(true);
    try {
      const bookingsQuery = query(
        collection(db, 'bookings'),
        where('userId', '==', currentUser.uid)
      );
      const snapshot = await getDocs(bookingsQuery);
      const loadedBookings = snapshot.docs
        .map((doc) => ({ id: doc.id, ...doc.data() } as BookingItem))
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      setBookings(loadedBookings);
    } catch (error) {
      console.error('Ошибка загрузки заявок:', error);
    } finally {
      setBookingsLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const filteredServices = services.filter((item) => activeCategory === 'all' || item.category === activeCategory);

  const handleBookService = async (service: ServiceItem) => {
    if (service.availableSpots === 0) return;
    const currentUser = auth.currentUser;

    if (!currentUser) {
      Alert.alert(t('error'), 'Чтобы оставить заявку, войдите в аккаунт.');
      return;
    }

    setBookingServiceId(service.id);

    try {
      await addDoc(collection(db, 'bookings'), {
        userId: currentUser.uid,
        userEmail: currentUser.email || '',
        serviceId: service.id,
        serviceTitle: service.title,
        serviceCategory: service.category,
        region: service.region || selectedRegion,
        status: 'new',
        price: service.price,
        priceUnit: service.priceUnit,
        vendorPhone: service.vendorPhone,
        address: service.address || '',
        coords: service.coords || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      await fetchBookings();

      Alert.alert(t('success'), 'Заявка отправлена менеджеру. Статус появится в админ-панели.');
    } catch (error) {
      console.error('Ошибка создания заявки:', error);
      Alert.alert(t('error'), 'Не удалось создать заявку. Попробуйте еще раз.');
      setBookingServiceId(null);
      return;
    }

    const message = `Здравствуйте! Меня интересует: *${service.title}* (${service.price} ${service.priceUnit}). Подскажите, есть ли свободные места?`;
    const url = `whatsapp://send?phone=${service.vendorPhone}&text=${encodeURIComponent(message)}`;
    try {
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) await Linking.openURL(url);
      else Alert.alert(t('error'), 'У вас не установлен WhatsApp.');
    } catch {
      Alert.alert(t('error'), 'Не удалось открыть приложение.');
    } finally {
      setBookingServiceId(null);
    }
  };

  const getBookingStatusLabel = (status?: BookingItem['status']) => {
    switch (status) {
      case 'processing': return 'В обработке';
      case 'confirmed': return 'Подтверждено';
      case 'cancelled': return 'Отменено';
      default: return 'Новая';
    }
  };

  const getBookingStatusStyle = (status?: BookingItem['status']) => {
    switch (status) {
      case 'processing': return styles.bookingStatusProcessing;
      case 'confirmed': return styles.bookingStatusConfirmed;
      case 'cancelled': return styles.bookingStatusCancelled;
      default: return styles.bookingStatusNew;
    }
  };

  const openServiceLocation = async (service: ServiceItem) => {
    if (!service.coords?.lat || !service.coords?.lon) {
      Alert.alert(t('error'), 'Для этого сервиса пока не указана точка на карте.');
      return;
    }

    const label = encodeURIComponent(service.title);
    const url = Platform.select({
      ios: `maps://?q=${label}&ll=${service.coords.lat},${service.coords.lon}`,
      android: `geo:${service.coords.lat},${service.coords.lon}?q=${service.coords.lat},${service.coords.lon}(${label})`,
      default: `https://www.google.com/maps/search/?api=1&query=${service.coords.lat},${service.coords.lon}`,
    }) as string;

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(t('error'), 'Не удалось открыть карту.');
    }
  };

  const callVendor = async (phone?: string) => {
    if (!phone) {
      Alert.alert(t('error'), 'Контактный телефон не указан.');
      return;
    }

    try {
      await Linking.openURL(`tel:${phone}`);
    } catch {
      Alert.alert(t('error'), 'Не удалось открыть номер телефона.');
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
          <Text style={styles.headerTitle}>{t('booking')}</Text>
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
                <Text style={[styles.filterText, activeCategory === cat.id && styles.filterTextActive]}>{t(cat.titleKey as TranslationKey)}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#C9A84C" />
            <Text style={styles.loadingText}>{t('loadingServices', { region: selectedRegion })}</Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
            <View style={styles.myBookingsSection}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Мои бронирования</Text>
                <TouchableOpacity onPress={fetchBookings} style={styles.refreshBtn}>
                  <Ionicons name="refresh" size={18} color="#C9A84C" />
                </TouchableOpacity>
              </View>
              {bookingsLoading ? (
                <View style={styles.bookingsLoading}>
                  <ActivityIndicator color="#C9A84C" />
                </View>
              ) : bookings.length === 0 ? (
                <View style={styles.emptyBookingBox}>
                  <Ionicons name="receipt-outline" size={24} color="#94A3B8" />
                  <Text style={styles.emptyBookingText}>Здесь появятся ваши заявки на туры, гидов, отели и сервисы.</Text>
                </View>
              ) : (
                bookings.map((booking) => (
                  <View key={booking.id} style={styles.bookingCard}>
                    <View style={styles.bookingHeader}>
                      <Text style={styles.bookingTitle}>{booking.serviceTitle || booking.id}</Text>
                      <Text style={[styles.bookingStatus, getBookingStatusStyle(booking.status)]}>
                        {getBookingStatusLabel(booking.status)}
                      </Text>
                    </View>
                    <Text style={styles.bookingMeta}>{booking.region || '—'}</Text>
                    <View style={styles.bookingFooter}>
                      <Text style={styles.bookingDate}>
                        Отправлена: {booking.createdAt ? booking.createdAt.slice(0, 10) : '—'}
                      </Text>
                      {!!booking.price && (
                        <Text style={styles.bookingPrice}>{booking.price} {booking.priceUnit || ''}</Text>
                      )}
                    </View>
                  </View>
                ))
              )}
            </View>

            {filteredServices.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="storefront-outline" size={64} color="#1A3F3F" />
                <Text style={styles.emptyText}>
                  {t('noServices', { region: selectedRegion })}
                </Text>
              </View>
            ) : (
              filteredServices.map((item) => (
                <View key={item.id} style={styles.card}>
                  <View style={styles.imageContainer}>
                    <Image source={{ uri: item.imageUrl }} style={styles.cardImage} />
                    <View style={[styles.spotsBadge, { backgroundColor: item.availableSpots > 0 ? '#C9A84C' : '#EF4444' }]}>
                      <Ionicons name={item.availableSpots > 0 ? 'checkmark-circle' : 'close-circle'} size={14} color="#0D2B2B" />
                      <Text style={styles.spotsText}>{item.availableSpots > 0 ? t('left', { count: item.availableSpots }) : t('noSpots')}</Text>
                    </View>
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
                    <View style={styles.infoGrid}>
                      <View style={styles.infoRow}>
                        <Ionicons name="call" size={17} color="#C9A84C" />
                        <Text style={styles.infoText}>{item.vendorPhone || 'Контакт не указан'}</Text>
                      </View>
                      <View style={styles.infoRow}>
                        <Ionicons name="location" size={17} color="#C9A84C" />
                        <Text style={styles.infoText}>{item.address || item.region || 'Адрес не указан'}</Text>
                      </View>
                      <View style={styles.infoRow}>
                        <Ionicons name="map" size={17} color="#C9A84C" />
                        <Text style={styles.infoText}>
                          {item.coords?.lat && item.coords?.lon ? `${item.coords.lat}, ${item.coords.lon}` : 'Точка на карте не указана'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.priceRow}>
                      <Text style={styles.price}>{item.price}</Text>
                      <Text style={styles.priceUnit}>{item.priceUnit}</Text>
                    </View>
                    <View style={styles.quickActions}>
                      <TouchableOpacity style={styles.secondaryBtn} onPress={() => callVendor(item.vendorPhone)}>
                        <Ionicons name="call-outline" size={18} color="#C9A84C" />
                        <Text style={styles.secondaryBtnText}>Позвонить</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.secondaryBtn} onPress={() => openServiceLocation(item)}>
                        <Ionicons name="navigate-outline" size={18} color="#C9A84C" />
                        <Text style={styles.secondaryBtnText}>Карта</Text>
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity 
                      style={[styles.bookBtn, item.availableSpots === 0 && styles.bookBtnDisabled]}
                      onPress={() => handleBookService(item)}
                      disabled={item.availableSpots === 0 || bookingServiceId === item.id}
                      activeOpacity={0.8}
                    >
                      {bookingServiceId === item.id ? (
                        <ActivityIndicator color="#0D2B2B" />
                      ) : (
                        <>
                          <Ionicons name="logo-whatsapp" size={20} color="#0D2B2B" />
                          <Text style={styles.bookBtnText}>{item.availableSpots > 0 ? t('book') : t('soldOut')}</Text>
                        </>
                      )}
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
  
  // Обновлен стиль emptyText и добавлен emptyContainer
  emptyContainer: { alignItems: 'center', marginTop: 40, paddingHorizontal: 20 },
  emptyText: { color: '#94A3B8', textAlign: 'center', marginTop: 16, fontSize: 16, lineHeight: 24 },
  
  listContent: { padding: 20, paddingBottom: 40 },
  myBookingsSection: { marginBottom: 24 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  refreshBtn: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(26, 63, 63, 0.85)', borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.22)' },
  bookingsLoading: { backgroundColor: 'rgba(26, 63, 63, 0.7)', padding: 16, borderRadius: 16, alignItems: 'center' },
  emptyBookingBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(26, 63, 63, 0.7)', padding: 14, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.14)' },
  emptyBookingText: { flex: 1, color: '#94A3B8', fontSize: 14, lineHeight: 20 },
  bookingCard: { backgroundColor: 'rgba(26, 63, 63, 0.7)', padding: 16, borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.16)' },
  bookingHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 8 },
  bookingTitle: { flex: 1, color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  bookingStatus: { overflow: 'hidden', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, fontSize: 12, fontWeight: 'bold' },
  bookingStatusNew: { color: '#0D2B2B', backgroundColor: '#C9A84C' },
  bookingStatusProcessing: { color: '#0D2B2B', backgroundColor: '#60A5FA' },
  bookingStatusConfirmed: { color: '#0D2B2B', backgroundColor: '#10B981' },
  bookingStatusCancelled: { color: '#FFFFFF', backgroundColor: '#EF4444' },
  bookingMeta: { color: '#94A3B8', fontSize: 14, marginBottom: 12 },
  bookingFooter: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  bookingDate: { color: '#64748B', fontSize: 13 },
  bookingPrice: { color: '#C9A84C', fontSize: 13, fontWeight: 'bold' },
  card: { backgroundColor: 'rgba(26, 63, 63, 0.7)', borderRadius: 24, marginBottom: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.2)' },
  imageContainer: { height: 200, width: '100%', position: 'relative' },
  cardImage: { width: '100%', height: '100%' },
  spotsBadge: { position: 'absolute', top: 16, left: 16, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, gap: 6 },
  spotsText: { color: '#0D2B2B', fontSize: 13, fontWeight: 'bold' },
  cardInfo: { padding: 20 },
  cardTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: 'bold', marginBottom: 8 },
  cardDesc: { color: '#E2E8F0', fontSize: 14, lineHeight: 20, marginBottom: 16 },
  infoGrid: { gap: 8, marginBottom: 16 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoText: { flex: 1, color: '#CBD5E1', fontSize: 13, lineHeight: 18 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 20, gap: 6 },
  price: { color: '#C9A84C', fontSize: 24, fontWeight: 'bold' },
  priceUnit: { color: '#94A3B8', fontSize: 14 },
  quickActions: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  secondaryBtn: { flex: 1, minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.35)', backgroundColor: 'rgba(13, 43, 43, 0.72)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  secondaryBtnText: { color: '#C9A84C', fontSize: 14, fontWeight: '800' },
  bookBtn: { backgroundColor: '#C9A84C', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderRadius: 16, gap: 10 },
  bookBtnDisabled: { backgroundColor: '#1A3F3F' },
  bookBtnText: { color: '#0D2B2B', fontSize: 16, fontWeight: 'bold' },
});
