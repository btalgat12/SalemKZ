import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { collection, getDocs } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator, Image, Platform, SafeAreaView,
    ScrollView, StatusBar, StyleSheet, Text,
    TouchableOpacity, View
} from 'react-native';
import { db } from '../../firebaseConfig';

// Категории — добавляйте новые сюда по мере наполнения базы
const CATEGORIES = ['Все', 'Природа', 'Святые места', 'Каньоны', 'Пляжи', 'История'];

interface Place {
  id: string;
  title: string;
  category: string;
  shortDesc: string;
  story: string;
  images: string[];
  coords: { lat: number; lon: number };
}

export default function AttractionsScreen() {
  const router = useRouter();
  const [places, setPlaces]           = useState<Place[]>([]);
  const [favorites, setFavorites]     = useState<string[]>([]);
  const [isLoading, setIsLoading]     = useState(true);
  const [activeTab, setActiveTab]     = useState<'all' | 'favorites'>('all');
  const [activeCategory, setActiveCategory] = useState('Все');

  // Загрузка мест из Firebase
  useEffect(() => {
    const fetchPlaces = async () => {
      try {
        const snapshot = await getDocs(collection(db, 'places'));
        const data = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Place[];
        setPlaces(data);
      } catch (error) {
        console.error('Ошибка загрузки мест:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchPlaces();
  }, []);

  // Загрузка избранного
  useEffect(() => {
    const loadFavorites = async () => {
      try {
        const saved = await AsyncStorage.getItem('@favorite_places');
        if (saved) setFavorites(JSON.parse(saved));
      } catch (error) {
        console.error('Ошибка загрузки закладок:', error);
      }
    };
    loadFavorites();
  }, []);

  const toggleFavorite = async (id: string) => {
    try {
      const updated = favorites.includes(id)
        ? favorites.filter(f => f !== id)
        : [...favorites, id];
      setFavorites(updated);
      await AsyncStorage.setItem('@favorite_places', JSON.stringify(updated));
    } catch (error) {
      console.error('Ошибка сохранения закладки:', error);
    }
  };

  // Фильтрация: сначала по вкладке, потом по категории
  const displayed = places
    .filter(p => activeTab === 'all' || favorites.includes(p.id))
    .filter(p => activeCategory === 'Все' || p.category === activeCategory);

  return (
    <SafeAreaView style={s.container}>
      {/* Шапка */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#C9A84C" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Интересные места</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Вкладки */}
      <View style={s.tabContainer}>
        <TouchableOpacity
          style={[s.tab, activeTab === 'all' && s.activeTab]}
          onPress={() => setActiveTab('all')}
        >
          <Text style={[s.tabText, activeTab === 'all' && s.activeTabText]}>
            Все места
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.tab, activeTab === 'favorites' && s.activeTab]}
          onPress={() => setActiveTab('favorites')}
        >
          <Text style={[s.tabText, activeTab === 'favorites' && s.activeTabText]}>
            Мой маршрут
          </Text>
        </TouchableOpacity>
      </View>

      {/* Категории-чипсы */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.chipsRow}
        style={s.chipsScroll}
      >
        {CATEGORIES.map(cat => (
          <TouchableOpacity
            key={cat}
            style={[s.chip, activeCategory === cat && s.chipActive]}
            onPress={() => setActiveCategory(cat)}
          >
            <Text style={[s.chipText, activeCategory === cat && s.chipTextActive]}>
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Контент */}
      {isLoading ? (
        <View style={s.loadingWrap}>
          <ActivityIndicator size="large" color="#C9A84C" />
          <Text style={s.loadingText}>Загружаем места...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={s.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {displayed.length === 0 ? (
            <View style={s.emptyContainer}>
              <Ionicons name="map-outline" size={64} color="#1A3F3F" />
              <Text style={s.emptyText}>
                {activeTab === 'favorites'
                  ? 'Вы ещё не добавили ни одного места в маршрут.'
                  : 'Места не найдены.'}
              </Text>
            </View>
          ) : (
            displayed.map(place => {
              const isFav = favorites.includes(place.id);
              return (
                <TouchableOpacity
                  key={place.id}
                  style={s.card}
                  activeOpacity={0.9}
                  onPress={() => router.push(`/screens/place/${place.id}` as any)}
                >
                  <View style={s.imageContainer}>
                    <Image
                      source={{ uri: place.images[0] }}
                      style={s.cardImage}
                    />
                    <View style={s.categoryBadge}>
                      <Text style={s.categoryText}>{place.category}</Text>
                    </View>
                    <TouchableOpacity
                      style={s.favBtn}
                      activeOpacity={0.8}
                      onPress={e => { e.stopPropagation(); toggleFavorite(place.id); }}
                    >
                      <Ionicons
                        name={isFav ? 'heart' : 'heart-outline'}
                        size={26}
                        color={isFav ? '#EF4444' : '#FFFFFF'}
                      />
                    </TouchableOpacity>
                  </View>
                  <View style={s.cardInfo}>
                    <Text style={s.cardTitle}>{place.title}</Text>
                    <Text style={s.cardDesc} numberOfLines={3}>
                      {place.shortDesc}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#0D2B2B', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15 },
  backBtn:      { padding: 8, backgroundColor: '#1A3F3F', borderRadius: 12 },
  headerTitle:  { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF' },

  tabContainer: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 12 },
  tab:          { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: '#1A3F3F' },
  activeTab:    { borderBottomColor: '#C9A84C' },
  tabText:      { color: '#94A3B8', fontSize: 16, fontWeight: '600' },
  activeTabText:{ color: '#C9A84C', fontWeight: 'bold' },

  chipsScroll:  { maxHeight: 48, marginBottom: 12 },
  chipsRow:     { paddingHorizontal: 20, gap: 8, alignItems: 'center' },
  chip:         { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#1A3F3F', borderWidth: 1, borderColor: 'rgba(201,168,76,0.2)' },
  chipActive:   { backgroundColor: '#C9A84C', borderColor: '#C9A84C' },
  chipText:     { color: '#94A3B8', fontSize: 13, fontWeight: '600' },
  chipTextActive:{ color: '#0D2B2B', fontWeight: 'bold' },

  loadingWrap:  { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText:  { color: '#94A3B8', fontSize: 15 },

  scrollContent:{ padding: 20 },
  emptyContainer:{ alignItems: 'center', marginTop: 60, paddingHorizontal: 20 },
  emptyText:    { color: '#94A3B8', fontSize: 16, textAlign: 'center', marginTop: 16, lineHeight: 24 },

  card:         { backgroundColor: '#1A3F3F', borderRadius: 24, marginBottom: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(201,168,76,0.15)' },
  imageContainer:{ height: 220, width: '100%', position: 'relative' },
  cardImage:    { width: '100%', height: '100%' },
  categoryBadge:{ position: 'absolute', top: 16, left: 16, backgroundColor: 'rgba(13,43,43,0.8)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  categoryText: { color: '#C9A84C', fontSize: 13, fontWeight: 'bold' },
  favBtn:       { position: 'absolute', top: 12, right: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(13,43,43,0.5)', justifyContent: 'center', alignItems: 'center' },
  cardInfo:     { padding: 20 },
  cardTitle:    { color: '#FFFFFF', fontSize: 22, fontWeight: 'bold', marginBottom: 8 },
  cardDesc:     { color: '#94A3B8', fontSize: 15, lineHeight: 22 },
});