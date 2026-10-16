import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions, Image, Linking,
  Platform, SafeAreaView, ScrollView, StatusBar,
  StyleSheet, Text, TouchableOpacity, View
} from 'react-native';
import { translate } from '../../../constants/i18n';
import { getPlaceCategoryLabel } from '../../../constants/placeCategories';
import { db } from '../../../firebaseConfig';
import { useLanguageStore } from '../../../store/languageStore';

const { width } = Dimensions.get('window');

interface Place {
  id: string;
  title: string;
  category: string;
  story: string;
  images?: string[];
  videos?: string[];
  address?: string;
  badges?: string[];
  difficulty?: string;
  duration?: string;
  season?: string;
  coords?: { lat?: number; lon?: number };
}

export default function PlaceDetailScreen() {
  const router = useRouter();
  const language = useLanguageStore((state) => state.language);
  const t = (key: Parameters<typeof translate>[0]) => translate(key, language);
  const { id } = useLocalSearchParams();
  const [place, setPlace]             = useState<Place | null>(null);
  const [isLoading, setIsLoading]     = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Загрузка конкретного места из Firebase по ID
  useEffect(() => {
    const fetchPlace = async () => {
      try {
        const ref  = doc(db, 'places', String(id));
        const snap = await getDoc(ref);
        if (snap.exists()) {
          setPlace({ id: snap.id, ...snap.data() } as Place);
        }
      } catch (error) {
        console.error('Ошибка загрузки места:', error);
      } finally {
        setIsLoading(false);
      }
    };
    if (id) fetchPlace();
  }, [id]);

  const handleScroll = (event: any) => {
    const slideSize = event.nativeEvent.layoutMeasurement.width;
    const index = event.nativeEvent.contentOffset.x / slideSize;
    setCurrentImageIndex(Math.round(index));
  };

  const handleOpenMaps = () => {
    if (!place) return;
    if (!place.coords?.lat || !place.coords?.lon) {
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.address || place.title)}`);
      return;
    }
    
    const latLng = `${place.coords.lat},${place.coords.lon}`;
    // Создаем правильную ссылку в зависимости от платформы (iOS или Android)
    const url = Platform.select({
      ios: `maps:0,0?q=${place.title}@${latLng}`,
      android: `geo:0,0?q=${latLng}(${place.title})`,
      default: `https://www.google.com/maps/search/?api=1&query=${latLng}`,
    });

    if (url) {
      Linking.openURL(url).catch(() =>
        // Если системные карты удалены, открываем просто в браузере
        Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${latLng}`)
      );
    }
  };

  // Экран загрузки
  if (isLoading) {
    return (
      <SafeAreaView style={s.container}>
        <View style={s.loadingWrap}>
          <ActivityIndicator size="large" color="#C9A84C" />
          <Text style={s.loadingText}>{t('loadingPlace')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Место не найдено
  if (!place) {
    return (
      <SafeAreaView style={s.container}>
        <View style={s.loadingWrap}>
          <Ionicons name="map-outline" size={64} color="#1A3F3F" />
          <Text style={s.loadingText}>{t('placeNotFound')}</Text>
          <TouchableOpacity style={s.backBtnCenter} onPress={() => router.back()}>
            <Text style={s.backBtnCenterText}>{t('back')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Кнопка Назад поверх фото */}
        <TouchableOpacity style={s.absoluteBackBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Слайдер фотографий */}
        <View style={s.sliderContainer}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
          >
            {(place.images && place.images.length > 0 ? place.images : ['']).map((img, index) => (
              img ? (
                <Image key={index} source={{ uri: img }} style={s.imageSlide} />
              ) : (
                <View key={index} style={s.imagePlaceholder}>
                  <Ionicons name="image-outline" size={54} color="#94A3B8" />
                </View>
              )
            ))}
          </ScrollView>
          <View style={s.indicatorContainer}>
            {(place.images && place.images.length > 0 ? place.images : ['']).map((_, index) => (
              <View
                key={index}
                style={[s.indicator, currentImageIndex === index && s.indicatorActive]}
              />
            ))}
          </View>
        </View>

        {/* Контент */}
        <View style={s.content}>
          <Text style={s.title}>{place.title}</Text>

          <View style={s.badge}>
            <Ionicons name="pricetag-outline" size={14} color="#C9A84C" />
            <Text style={s.badgeText}>{getPlaceCategoryLabel(place.category, t)}</Text>
          </View>

          <View style={s.infoGrid}>
            {!!place.duration && (
              <View style={s.infoPill}>
                <Ionicons name="time-outline" size={15} color="#C9A84C" />
                <Text style={s.infoPillText}>{place.duration}</Text>
              </View>
            )}
            {!!place.season && (
              <View style={s.infoPill}>
                <Ionicons name="partly-sunny-outline" size={15} color="#C9A84C" />
                <Text style={s.infoPillText}>{place.season}</Text>
              </View>
            )}
            {!!place.difficulty && (
              <View style={s.infoPill}>
                <Ionicons name="speedometer-outline" size={15} color="#C9A84C" />
                <Text style={s.infoPillText}>{place.difficulty}</Text>
              </View>
            )}
          </View>

          {!!place.badges?.length && (
            <View style={s.badgeList}>
              {place.badges.map((badge) => (
                <Text key={badge} style={s.softBadge}>{badge}</Text>
              ))}
            </View>
          )}

          <Text style={s.sectionTitle}>{t('legendHistory')}</Text>
          <Text style={s.storyText}>{place.story}</Text>

          {!!place.videos?.length && (
            <View style={s.videoSection}>
              <Text style={s.sectionTitle}>Видео</Text>
              {place.videos.map((videoUrl, index) => (
                <TouchableOpacity
                  key={`${videoUrl}-${index}`}
                  style={s.videoBtn}
                  onPress={() => Linking.openURL(videoUrl)}
                  activeOpacity={0.85}
                >
                  <View style={s.videoIcon}>
                    <Ionicons name="play" size={20} color="#0D2B2B" />
                  </View>
                  <View style={s.videoTextBox}>
                    <Text style={s.videoTitle}>Видео {index + 1}</Text>
                    <Text style={s.videoUrl} numberOfLines={1}>{videoUrl}</Text>
                  </View>
                  <Ionicons name="open-outline" size={20} color="#C9A84C" />
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Карточка маршрута */}
          <View style={s.mapCard}>
            <View style={s.mapInfo}>
              <Ionicons name="location" size={24} color="#EF4444" />
              <View>
                <Text style={s.mapTitle}>{t('location')}</Text>
                {!!place.address && <Text style={s.mapAddress}>{place.address}</Text>}
                <Text style={s.mapCoords}>
                  {place.coords?.lat && place.coords?.lon
                    ? `${place.coords.lat.toFixed(4)}, ${place.coords.lon.toFixed(4)}`
                    : 'Координаты не указаны'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={s.navigateBtn}
              onPress={handleOpenMaps}
              activeOpacity={0.8}
            >
              <Text style={s.navigateBtnText}>{t('directions')}</Text>
              <Ionicons name="navigate-circle" size={24} color="#0D2B2B" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container:      { flex: 1, backgroundColor: '#0D2B2B', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  loadingWrap:    { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  loadingText:    { color: '#94A3B8', fontSize: 16 },
  backBtnCenter:  { marginTop: 8, backgroundColor: '#C9A84C', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  backBtnCenterText:{ color: '#0D2B2B', fontWeight: 'bold', fontSize: 15 },

  absoluteBackBtn:{ position: 'absolute', top: 20, left: 20, zIndex: 10, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(13,43,43,0.6)', justifyContent: 'center', alignItems: 'center' },

  sliderContainer:{ height: 350, position: 'relative' },
  imageSlide:     { width, height: 350 },
  imagePlaceholder:{ width, height: 350, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1A3F3F' },
  indicatorContainer:{ position: 'absolute', bottom: 20, width: '100%', flexDirection: 'row', justifyContent: 'center', gap: 8 },
  indicator:      { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.4)' },
  indicatorActive:{ backgroundColor: '#C9A84C', width: 24 },

  content:        { padding: 24, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: '#0D2B2B', marginTop: -30 },
  title:          { fontSize: 26, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 12 },

  badge:          { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(201,168,76,0.15)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, gap: 6, marginBottom: 24 },
  badgeText:      { color: '#C9A84C', fontSize: 14, fontWeight: 'bold' },
  infoGrid:       { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  infoPill:       { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#1A3F3F', borderWidth: 1, borderColor: 'rgba(201,168,76,0.18)', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 999 },
  infoPillText:   { color: '#E2E8F0', fontSize: 13, fontWeight: '700' },
  badgeList:      { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 22 },
  softBadge:      { overflow: 'hidden', color: '#CBD5E1', backgroundColor: 'rgba(255,255,255,0.06)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, fontSize: 12, fontWeight: '800' },

  sectionTitle:   { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 12 },
  storyText:      { fontSize: 16, color: '#94A3B8', lineHeight: 26, marginBottom: 30 },

  videoSection:   { marginBottom: 26 },
  videoBtn:       { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: '#1A3F3F', borderWidth: 1, borderColor: 'rgba(201,168,76,0.2)', marginBottom: 10 },
  videoIcon:      { width: 40, height: 40, borderRadius: 12, backgroundColor: '#C9A84C', alignItems: 'center', justifyContent: 'center' },
  videoTextBox:   { flex: 1, minWidth: 0 },
  videoTitle:     { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  videoUrl:       { color: '#94A3B8', fontSize: 12, marginTop: 3 },

  mapCard:        { backgroundColor: '#1A3F3F', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(201,168,76,0.2)' },
  mapInfo:        { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  mapTitle:       { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  mapAddress:     { color: '#E2E8F0', fontSize: 14, marginTop: 4 },
  mapCoords:      { color: '#94A3B8', fontSize: 14, marginTop: 4 },

  navigateBtn:    { flexDirection: 'row', backgroundColor: '#C9A84C', paddingVertical: 16, borderRadius: 16, justifyContent: 'center', alignItems: 'center', gap: 10 },
  navigateBtnText:{ color: '#0D2B2B', fontSize: 18, fontWeight: 'bold' },
});
