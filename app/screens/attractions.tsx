import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { collection, getDocs, query, where } from 'firebase/firestore';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { translate, type TranslationKey } from '../../constants/i18n';
import { getPlaceCategoryLabel, isPlaceCategoryMatch } from '../../constants/placeCategories';
import { db } from '../../firebaseConfig';
import { useLanguageStore } from '../../store/languageStore';
import { useRegionStore } from '../../store/regionStore';

type SortMode = 'popular' | 'nearby' | 'new';

const CATEGORIES = [
  { id: 'all', titleKey: 'all' as TranslationKey, icon: 'sparkles-outline' },
  { id: 'nature', titleKey: 'nature' as TranslationKey, icon: 'leaf-outline' },
  { id: 'holyPlaces', titleKey: 'holyPlaces' as TranslationKey, icon: 'heart-outline' },
  { id: 'canyons', titleKey: 'canyons' as TranslationKey, icon: 'trail-sign-outline' },
  { id: 'beaches', titleKey: 'beaches' as TranslationKey, icon: 'water-outline' },
  { id: 'history', titleKey: 'history' as TranslationKey, icon: 'library-outline' },
  { id: 'nearbyRoutes', titleKey: 'nearbyRoutes' as TranslationKey, icon: 'navigate-outline' },
];

interface Place {
  id: string;
  title?: string;
  category?: string;
  shortDesc?: string;
  story?: string;
  images?: string[];
  coords?: { lat?: number; lon?: number };
  region?: string;
  address?: string;
  isRecommended?: boolean;
  badges?: string[];
  difficulty?: string;
  duration?: string;
  season?: string;
  createdAt?: string | { seconds?: number };
  sortOrder?: number;
}

const getImageUrl = (place: Place) => place.images?.find(Boolean) || '';

const getCreatedTime = (value: Place['createdAt']) => {
  if (!value) return 0;
  if (typeof value === 'string') return new Date(value).getTime() || 0;
  if (typeof value.seconds === 'number') return value.seconds * 1000;
  return 0;
};

const toRadians = (value: number) => (value * Math.PI) / 180;

const getDistanceKm = (place: Place, location: Location.LocationObject | null) => {
  if (!location || typeof place.coords?.lat !== 'number' || typeof place.coords?.lon !== 'number') {
    return null;
  }

  const earthRadiusKm = 6371;
  const latDelta = toRadians(place.coords.lat - location.coords.latitude);
  const lonDelta = toRadians(place.coords.lon - location.coords.longitude);
  const startLat = toRadians(location.coords.latitude);
  const endLat = toRadians(place.coords.lat);
  const value =
    Math.sin(latDelta / 2) * Math.sin(latDelta / 2) +
    Math.cos(startLat) * Math.cos(endLat) * Math.sin(lonDelta / 2) * Math.sin(lonDelta / 2);

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
};

const formatDistance = (distanceKm: number | null) => {
  if (distanceKm === null) return '';
  if (distanceKm < 1) return `${Math.round(distanceKm * 1000)} м`;
  return `${distanceKm.toFixed(distanceKm < 10 ? 1 : 0)} км`;
};

export default function AttractionsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const language = useLanguageStore((state) => state.language);
  const t = (key: TranslationKey, params?: Record<string, string | number>) => translate(key, language, params);
  const [places, setPlaces] = useState<Place[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('popular');
  const [showRouteOnly, setShowRouteOnly] = useState(false);
  const [deviceLocation, setDeviceLocation] = useState<Location.LocationObject | null>(null);

  const { selectedRegion } = useRegionStore();

  useEffect(() => {
    const fetchPlaces = async () => {
      try {
        setIsLoading(true);
        const q = query(collection(db, 'places'), where('region', '==', selectedRegion));
        const snapshot = await getDocs(q);
        setPlaces(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Place)));
      } catch (error) {
        console.error('Ошибка загрузки мест:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPlaces();
  }, [selectedRegion]);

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

  const requestDeviceLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setDeviceLocation(currentLocation);
    } catch (error) {
      console.log('Ошибка определения расстояния:', error);
    }
  };

  const handleSortChange = (mode: SortMode) => {
    setSortMode(mode);
    if (mode === 'nearby' && !deviceLocation) {
      requestDeviceLocation();
    }
  };

  const toggleFavorite = async (id: string) => {
    try {
      const updated = favorites.includes(id)
        ? favorites.filter((favoriteId) => favoriteId !== id)
        : [...favorites, id];

      setFavorites(updated);
      await AsyncStorage.setItem('@favorite_places', JSON.stringify(updated));
    } catch (error) {
      console.error('Ошибка сохранения закладки:', error);
    }
  };

  const filteredPlaces = useMemo(() => {
    const queryText = searchQuery.trim().toLowerCase();

    return places
      .filter((place) => !showRouteOnly || favorites.includes(place.id))
      .filter((place) => isPlaceCategoryMatch(place.category, activeCategory))
      .filter((place) => {
        if (!queryText) return true;
        return [place.title, place.shortDesc, place.address, place.story]
          .some((value) => String(value || '').toLowerCase().includes(queryText));
      });
  }, [activeCategory, favorites, places, searchQuery, showRouteOnly]);

  const sortedPlaces = useMemo(() => {
    return [...filteredPlaces].sort((left, right) => {
      if (sortMode === 'nearby') {
        const leftDistance = getDistanceKm(left, deviceLocation) ?? Number.POSITIVE_INFINITY;
        const rightDistance = getDistanceKm(right, deviceLocation) ?? Number.POSITIVE_INFINITY;
        return leftDistance - rightDistance;
      }

      if (sortMode === 'new') {
        return getCreatedTime(right.createdAt) - getCreatedTime(left.createdAt);
      }

      const recommendedDelta = Number(Boolean(right.isRecommended)) - Number(Boolean(left.isRecommended));
      if (recommendedDelta !== 0) return recommendedDelta;
      return (left.sortOrder ?? 9999) - (right.sortOrder ?? 9999);
    });
  }, [deviceLocation, filteredPlaces, sortMode]);

  const featuredPlace = useMemo(() => {
    if (showRouteOnly) return null;
    return sortedPlaces.find((place) => place.isRecommended && getImageUrl(place)) || sortedPlaces.find(getImageUrl) || sortedPlaces[0] || null;
  }, [showRouteOnly, sortedPlaces]);

  const listPlaces = sortedPlaces;
  const placeCardWidth = width < 380 ? '100%' : (width - 52) / 2;

  const renderFavoriteButton = (place: Place, variant: 'light' | 'dark' = 'dark') => {
    const isFavorite = favorites.includes(place.id);
    return (
      <TouchableOpacity
        style={[styles.favoriteButton, variant === 'light' && styles.favoriteButtonLight]}
        activeOpacity={0.82}
        onPress={() => toggleFavorite(place.id)}
      >
        <Ionicons
          name={isFavorite ? 'heart' : 'heart-outline'}
          size={22}
          color={isFavorite ? '#EF4444' : '#FFFFFF'}
        />
      </TouchableOpacity>
    );
  };

  const renderMeta = (place: Place, maxItems = 3) => {
    const distance = formatDistance(getDistanceKm(place, deviceLocation));
    const meta = [
      place.duration && { icon: 'time-outline', label: place.duration },
      place.season && { icon: 'partly-sunny-outline', label: place.season },
      place.difficulty && { icon: 'speedometer-outline', label: place.difficulty },
      distance && { icon: 'navigate-outline', label: distance },
    ].filter(Boolean) as { icon: string; label: string }[];

    if (meta.length === 0) return null;

    return (
      <View style={styles.metaRow}>
        {meta.slice(0, maxItems).map((item) => (
          <View key={`${place.id}-${item.icon}-${item.label}`} style={styles.metaPill}>
            <Ionicons name={item.icon as any} size={13} color="#C9A84C" />
            <Text style={styles.metaText}>{item.label}</Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#C9A84C" />
          </TouchableOpacity>
          <View style={styles.headerTextBlock}>
            <Text style={styles.regionLabel}>{selectedRegion}</Text>
            <Text style={styles.title}>{t('attractions')}</Text>
          </View>
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={19} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t('searchPlaces')}
            placeholderTextColor="#64748B"
          />
          {!!searchQuery && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {CATEGORIES.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={[styles.categoryButton, activeCategory === category.id && styles.categoryButtonActive]}
              onPress={() => setActiveCategory(category.id)}
              activeOpacity={0.82}
            >
              <Ionicons
                name={category.icon as any}
                size={18}
                color={activeCategory === category.id ? '#0D2B2B' : '#C9A84C'}
              />
              <Text style={[styles.categoryButtonText, activeCategory === category.id && styles.categoryButtonTextActive]}>
                {t(category.titleKey)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color="#C9A84C" />
            <Text style={styles.loadingText}>{t('loadingPlaces')}</Text>
          </View>
        ) : (
          <>
            {featuredPlace && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>{t('recommendedPlaces')}</Text>
                  <Text style={styles.sectionCount}>{places.length}</Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => router.push(`/screens/place/${featuredPlace.id}` as any)}
                >
                  <ImageBackground source={{ uri: getImageUrl(featuredPlace) }} style={styles.featuredCard} imageStyle={styles.featuredImage}>
                    <View style={styles.featuredShade} />
                    {renderFavoriteButton(featuredPlace, 'light')}
                    <View style={styles.featuredContent}>
                      <Text style={styles.featuredCategory}>{getPlaceCategoryLabel(featuredPlace.category, t)}</Text>
                      <Text style={styles.featuredTitle}>{featuredPlace.title || t('attractions')}</Text>
                      {!!featuredPlace.shortDesc && (
                        <Text style={styles.featuredDesc} numberOfLines={2}>{featuredPlace.shortDesc}</Text>
                      )}
                      {renderMeta(featuredPlace)}
                    </View>
                  </ImageBackground>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.actionGrid}>
              <TouchableOpacity style={styles.actionPanel} activeOpacity={0.86} onPress={() => router.push('/screens/maps' as any)}>
                <View style={styles.actionIcon}>
                  <Ionicons name="map-outline" size={22} color="#0D2B2B" />
                </View>
                <View style={styles.actionTextBlock}>
                  <Text style={styles.actionTitle}>{t('openRegionMap')}</Text>
                  <Text style={styles.actionSubtitle}>{selectedRegion}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#C9A84C" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.routePanel} activeOpacity={0.86} onPress={() => setShowRouteOnly((value) => !value)}>
                <View style={styles.actionIcon}>
                  <Ionicons name={showRouteOnly ? 'albums' : 'heart-outline'} size={22} color="#0D2B2B" />
                </View>
                <View style={styles.actionTextBlock}>
                  <Text style={styles.actionTitle}>{t('myRoute')}</Text>
                  <Text style={styles.actionSubtitle}>{t('placesInRoute', { count: favorites.length })}</Text>
                </View>
              </TouchableOpacity>
            </View>

            <Text style={styles.routeHint}>{t('routeHint')}</Text>

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{showRouteOnly ? t('myRoute') : t('allPlacesSection')}</Text>
                <Text style={styles.sectionCount}>{sortedPlaces.length}</Text>
              </View>

              <View style={styles.sortRow}>
                {([
                  ['popular', 'sortPopular'],
                  ['nearby', 'sortNearby'],
                  ['new', 'sortNew'],
                ] as [SortMode, TranslationKey][]).map(([mode, labelKey]) => (
                  <TouchableOpacity
                    key={mode}
                    style={[styles.sortButton, sortMode === mode && styles.sortButtonActive]}
                    onPress={() => handleSortChange(mode)}
                  >
                    <Text style={[styles.sortText, sortMode === mode && styles.sortTextActive]}>{t(labelKey)}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {listPlaces.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="map-outline" size={58} color="#1A3F3F" />
                  <Text style={styles.emptyText}>
                    {showRouteOnly ? t('noFavorites') : t('noPlaces', { region: selectedRegion })}
                  </Text>
                </View>
              ) : (
                <View style={styles.placeGrid}>
                  {listPlaces.map((place) => (
                    <TouchableOpacity
                      key={place.id}
                      style={[styles.placeCard, { width: placeCardWidth }]}
                      activeOpacity={0.88}
                      onPress={() => router.push(`/screens/place/${place.id}` as any)}
                    >
                      <View style={styles.placeImageBox}>
                        {getImageUrl(place) ? (
                          <Image source={{ uri: getImageUrl(place) }} style={styles.placeImage} />
                        ) : (
                          <View style={styles.placeImagePlaceholder}>
                            <Ionicons name="image-outline" size={34} color="#94A3B8" />
                          </View>
                        )}
                        <View style={styles.placeCategoryBadge}>
                          <Text style={styles.placeCategoryText}>{getPlaceCategoryLabel(place.category, t)}</Text>
                        </View>
                        {renderFavoriteButton(place)}
                      </View>
                      <View style={styles.placeBody}>
                        <Text style={styles.placeTitle} numberOfLines={2}>{place.title || t('attractions')}</Text>
                        <Text style={styles.placeAddress} numberOfLines={1}>
                          {place.address || place.region || selectedRegion}
                        </Text>
                        {renderMeta(place, 2)}
                        {!!place.badges?.length && (
                          <View style={styles.badgeRow}>
                            {place.badges.slice(0, 1).map((badge) => (
                              <Text key={`${place.id}-${badge}`} style={styles.softBadge}>{badge}</Text>
                            ))}
                          </View>
                        )}
                        <View style={styles.detailsRow}>
                          <Text style={styles.detailsText}>{t('details')}</Text>
                          <Ionicons name="arrow-forward" size={16} color="#C9A84C" />
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D2B2B', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  scrollContent: { paddingBottom: 36 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14 },
  backButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#1A3F3F', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(201,168,76,0.2)' },
  headerTextBlock: { flex: 1, minWidth: 0 },
  regionLabel: { color: '#C9A84C', fontSize: 13, fontWeight: '800' },
  title: { color: '#FFFFFF', fontSize: 28, fontWeight: '900', marginTop: 2 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 20, height: 50, borderRadius: 16, backgroundColor: '#1A3F3F', paddingHorizontal: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  searchInput: { flex: 1, color: '#FFFFFF', fontSize: 15, minWidth: 0 },
  categoryRow: { paddingHorizontal: 20, paddingVertical: 16, gap: 10 },
  categoryButton: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 42, paddingHorizontal: 14, borderRadius: 16, backgroundColor: '#1A3F3F', borderWidth: 1, borderColor: 'rgba(201,168,76,0.18)' },
  categoryButtonActive: { backgroundColor: '#C9A84C', borderColor: '#C9A84C' },
  categoryButtonText: { color: '#CBD5E1', fontSize: 14, fontWeight: '800' },
  categoryButtonTextActive: { color: '#0D2B2B' },
  loadingWrap: { minHeight: 360, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: '#94A3B8', fontSize: 15 },
  section: { paddingHorizontal: 20, marginTop: 4 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '900' },
  sectionCount: { color: '#C9A84C', fontSize: 13, fontWeight: '900', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(201,168,76,0.12)' },
  featuredCard: { height: 330, overflow: 'hidden', justifyContent: 'flex-end', borderRadius: 22, backgroundColor: '#1A3F3F' },
  featuredImage: { borderRadius: 22 },
  featuredShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(2,16,16,0.42)' },
  featuredContent: { padding: 18 },
  featuredCategory: { alignSelf: 'flex-start', overflow: 'hidden', color: '#0D2B2B', backgroundColor: '#C9A84C', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, fontSize: 12, fontWeight: '900', marginBottom: 10 },
  featuredTitle: { color: '#FFFFFF', fontSize: 28, fontWeight: '900' },
  featuredDesc: { color: '#E2E8F0', fontSize: 15, lineHeight: 21, marginTop: 6 },
  favoriteButton: { position: 'absolute', top: 10, right: 10, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(13,43,43,0.62)', alignItems: 'center', justifyContent: 'center', zIndex: 5 },
  favoriteButtonLight: { top: 14, right: 14, backgroundColor: 'rgba(13,43,43,0.55)' },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  metaPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(13,43,43,0.72)', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 999 },
  metaText: { color: '#E2E8F0', fontSize: 12, fontWeight: '800' },
  actionGrid: { gap: 10, paddingHorizontal: 20, marginTop: 18 },
  actionPanel: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, padding: 14, borderRadius: 18, backgroundColor: '#1A3F3F', borderWidth: 1, borderColor: 'rgba(201,168,76,0.18)' },
  routePanel: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, padding: 14, borderRadius: 18, backgroundColor: 'rgba(201,168,76,0.1)', borderWidth: 1, borderColor: 'rgba(201,168,76,0.28)' },
  actionIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#C9A84C', alignItems: 'center', justifyContent: 'center' },
  actionTextBlock: { flex: 1, minWidth: 0 },
  actionTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  actionSubtitle: { color: '#94A3B8', fontSize: 13, fontWeight: '700', marginTop: 3 },
  routeHint: { color: '#94A3B8', fontSize: 13, lineHeight: 19, marginHorizontal: 20, marginTop: 10, marginBottom: 18 },
  sortRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  sortButton: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 38, borderRadius: 13, backgroundColor: '#1A3F3F', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  sortButtonActive: { backgroundColor: '#C9A84C', borderColor: '#C9A84C' },
  sortText: { color: '#94A3B8', fontSize: 13, fontWeight: '900' },
  sortTextActive: { color: '#0D2B2B' },
  emptyContainer: { alignItems: 'center', paddingVertical: 44, paddingHorizontal: 20 },
  emptyText: { color: '#94A3B8', textAlign: 'center', fontSize: 15, lineHeight: 22, marginTop: 12 },
  placeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'flex-start' },
  placeCard: { alignSelf: 'flex-start', minHeight: 286, borderRadius: 18, padding: 8, backgroundColor: '#1A3F3F', borderWidth: 1, borderColor: 'rgba(201,168,76,0.14)' },
  placeImageBox: { width: '100%', height: 128, borderRadius: 15, overflow: 'hidden', backgroundColor: '#0D2B2B' },
  placeImage: { width: '100%', height: '100%' },
  placeImagePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  placeCategoryBadge: { position: 'absolute', left: 8, bottom: 8, right: 8, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: 'rgba(13,43,43,0.78)' },
  placeCategoryText: { color: '#C9A84C', fontSize: 11, fontWeight: '900', textAlign: 'center' },
  placeBody: { flex: 1, minWidth: 0, paddingHorizontal: 4, paddingTop: 10, paddingBottom: 2 },
  placeTitle: { color: '#FFFFFF', fontSize: 15, lineHeight: 19, fontWeight: '900' },
  placeAddress: { color: '#C9A84C', fontSize: 12, fontWeight: '800', marginTop: 5 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 9 },
  softBadge: { overflow: 'hidden', color: '#CBD5E1', backgroundColor: 'rgba(255,255,255,0.06)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, fontSize: 11, fontWeight: '800' },
  detailsRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 'auto', paddingTop: 8 },
  detailsText: { color: '#C9A84C', fontSize: 13, fontWeight: '900' },
});
