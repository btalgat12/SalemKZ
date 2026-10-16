import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, getDocs, query, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { translate } from '../constants/i18n';
import { db } from '../firebaseConfig';
import { useLanguageStore } from '../store/languageStore';
import { useRegionStore } from '../store/regionStore';

interface Place {
  id: string;
  title: string;
  category: string;
  coords?: { lat?: number; lon?: number };
  region: string;
}

export default function MapsScreenWeb() {
  const router = useRouter();
  const language = useLanguageStore((state) => state.language);
  const t = (key: Parameters<typeof translate>[0]) => translate(key, language);
  const { selectedRegion } = useRegionStore();
  const [markers, setMarkers] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMarkers = async () => {
      setLoading(true);

      try {
        const markersQuery = query(
          collection(db, 'places'),
          where('region', '==', selectedRegion)
        );
        const snapshot = await getDocs(markersQuery);
        setMarkers(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Place)));
      } catch (error) {
        console.error('Ошибка при загрузке мест для web-карты:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMarkers();
  }, [selectedRegion]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={26} color="#C9A84C" />
        </TouchableOpacity>
        <View>
          <Text style={styles.eyebrow}>Web map</Text>
          <Text style={styles.title}>{selectedRegion}</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color="#C9A84C" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {markers.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="map-outline" size={34} color="#94A3B8" />
              <Text style={styles.emptyText}>Для этого региона пока нет точек на карте.</Text>
            </View>
          ) : (
            markers.map((place) => (
              <TouchableOpacity
                key={place.id}
                style={styles.placeCard}
                activeOpacity={0.85}
                onPress={() => router.push(`/screens/place/${place.id}` as any)}
              >
                <View style={styles.placeIcon}>
                  <Ionicons name="location" size={22} color="#0D2B2B" />
                </View>
                <View style={styles.placeBody}>
                  <Text style={styles.placeTitle}>{place.title}</Text>
                  <Text style={styles.placeMeta}>{place.category || 'Место'}</Text>
                  <Text style={styles.coords}>
                    {place.coords?.lat && place.coords?.lon
                      ? `${place.coords.lat}, ${place.coords.lon}`
                      : 'Координаты не указаны'}
                  </Text>
                </View>
                <Text style={styles.link}>{t('details')}</Text>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D2B2B',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 34,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(201, 168, 76, 0.18)',
    backgroundColor: '#123434',
  },
  backBtn: {
    backgroundColor: '#1A3F3F',
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 76, 0.3)',
  },
  eyebrow: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    padding: 18,
    gap: 12,
  },
  emptyBox: {
    alignItems: 'center',
    gap: 10,
    padding: 24,
    borderRadius: 16,
    backgroundColor: '#1A3F3F',
  },
  emptyText: {
    color: '#94A3B8',
    fontSize: 15,
    textAlign: 'center',
  },
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#1A3F3F',
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 76, 0.14)',
  },
  placeIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#C9A84C',
  },
  placeBody: {
    flex: 1,
    minWidth: 0,
  },
  placeTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  placeMeta: {
    color: '#C9A84C',
    fontSize: 13,
    marginTop: 2,
  },
  coords: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
  },
  link: {
    color: '#C9A84C',
    fontSize: 13,
    fontWeight: '800',
  },
});
