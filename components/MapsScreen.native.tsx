import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
// Добавляем инструменты для работы с Firestore
import { collection, getDocs, query, where } from 'firebase/firestore';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { translate } from '../constants/i18n';
// Добавляем Marker и Callout для булавок на карте
import MapView, { Callout, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { db } from '../firebaseConfig';

// Импортируем наше хранилище региона
import { useLanguageStore } from '../store/languageStore';
import { useRegionStore } from '../store/regionStore';

// Словарь координат для центрирования карты по регионам
const REGION_COORDINATES: Record<string, { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number }> = {
  'г. Астана': { latitude: 51.1605, longitude: 71.4704, latitudeDelta: 0.18, longitudeDelta: 0.18 },
  'г. Алматы': { latitude: 43.2389, longitude: 76.8897, latitudeDelta: 0.18, longitudeDelta: 0.18 },
  'г. Шымкент': { latitude: 42.3417, longitude: 69.5901, latitudeDelta: 0.18, longitudeDelta: 0.18 },
  'Абайская область': { latitude: 48.4456, longitude: 80.1797, latitudeDelta: 4.5, longitudeDelta: 4.5 },
  'Акмолинская область': { latitude: 52.0833, longitude: 69.3333, latitudeDelta: 4.5, longitudeDelta: 4.5 },
  'Актюбинская область': { latitude: 48.7797, longitude: 57.9974, latitudeDelta: 5.2, longitudeDelta: 5.2 },
  'Алматинская область': { latitude: 44.2000, longitude: 77.5000, latitudeDelta: 3.5, longitudeDelta: 3.5 },
  'Атырауская область': { latitude: 47.1167, longitude: 51.8833, latitudeDelta: 4.3, longitudeDelta: 4.3 },
  'Восточно-Казахстанская область': { latitude: 49.9483, longitude: 82.6284, latitudeDelta: 3.8, longitudeDelta: 3.8 },
  'Жамбылская область': { latitude: 44.0000, longitude: 72.0000, latitudeDelta: 4.0, longitudeDelta: 4.0 },
  'Жетысуская область': { latitude: 45.0156, longitude: 78.3739, latitudeDelta: 3.8, longitudeDelta: 3.8 },
  'Западно-Казахстанская область': { latitude: 49.5678, longitude: 50.8067, latitudeDelta: 4.4, longitudeDelta: 4.4 },
  'Карагандинская область': { latitude: 48.0196, longitude: 71.4261, latitudeDelta: 5.2, longitudeDelta: 5.2 },
  'Костанайская область': { latitude: 52.2833, longitude: 64.0000, latitudeDelta: 4.6, longitudeDelta: 4.6 },
  'Кызылординская область': { latitude: 45.0000, longitude: 64.0000, latitudeDelta: 4.5, longitudeDelta: 4.5 },
  'Мангистауская область': { latitude: 43.6481, longitude: 51.1706, latitudeDelta: 2.5, longitudeDelta: 2.5 },
  'Павлодарская область': { latitude: 52.2873, longitude: 76.9674, latitudeDelta: 3.8, longitudeDelta: 3.8 },
  'Северо-Казахстанская область': { latitude: 54.8732, longitude: 69.1505, latitudeDelta: 3.5, longitudeDelta: 3.5 },
  'Туркестанская область': { latitude: 43.3021, longitude: 68.2542, latitudeDelta: 2.5, longitudeDelta: 2.5 },
  'Улытауская область': { latitude: 48.0000, longitude: 67.0000, latitudeDelta: 4.5, longitudeDelta: 4.5 },
  'Алматы': { latitude: 43.2389, longitude: 76.8897, latitudeDelta: 0.18, longitudeDelta: 0.18 },
  'Астана': { latitude: 51.1605, longitude: 71.4704, latitudeDelta: 0.18, longitudeDelta: 0.18 },
  'Шымкент': { latitude: 42.3417, longitude: 69.5901, latitudeDelta: 0.18, longitudeDelta: 0.18 },
};

interface Place {
  id: string;
  title: string;
  category: string;
  coords: { lat: number; lon: number };
  region: string;
}

const toFiniteCoordinate = (value: unknown) => {
  const numberValue = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(numberValue) ? numberValue : null;
};

const normalizePlace = (id: string, data: Record<string, any>): Place | null => {
  const latitude = toFiniteCoordinate(data.coords?.lat ?? data.coords?.latitude);
  const longitude = toFiniteCoordinate(data.coords?.lon ?? data.coords?.lng ?? data.coords?.longitude);

  if (latitude === null || longitude === null) {
    return null;
  }

  return {
    id,
    title: String(data.title || data.name || 'Локация'),
    category: String(data.category || ''),
    coords: { lat: latitude, lon: longitude },
    region: String(data.region || ''),
  };
};

const LOCATION_TIMEOUT_MS = 9000;

const withTimeout = async (
  locationPromise: Promise<Location.LocationObject>,
  timeoutMs = LOCATION_TIMEOUT_MS
) => {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), timeoutMs);
  });

  try {
    return await Promise.race([locationPromise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

const waitForWatchedLocation = async () => {
  let subscription: Location.LocationSubscription | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  return new Promise<Location.LocationObject | null>((resolve) => {
    const finish = (value: Location.LocationObject | null) => {
      if (timer) clearTimeout(timer);
      subscription?.remove();
      resolve(value);
    };

    timer = setTimeout(() => finish(null), LOCATION_TIMEOUT_MS);

    Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Balanced,
        distanceInterval: 1,
        timeInterval: 1000,
      },
      (nextLocation) => finish(nextLocation)
    )
      .then((nextSubscription) => {
        subscription = nextSubscription;
      })
      .catch(() => finish(null));
  });
};

export default function MapsScreen() {
  const router = useRouter();
  const language = useLanguageStore((state) => state.language);
  const t = (key: Parameters<typeof translate>[0]) => translate(key, language);
  const mapRef = useRef<MapView>(null);
  const isLocatingRef = useRef(false);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [gpsMessage, setGpsMessage] = useState('');
  
  // Состояние для хранения меток текущего региона
  const [markers, setMarkers] = useState<Place[]>([]);

  // Получаем текущий выбранный регион из глобального хранилища
  const { selectedRegion } = useRegionStore();

  // Определение стартового региона для карты
  const initialMapRegion = REGION_COORDINATES[selectedRegion] || REGION_COORDINATES['Мангистауская область'];

  const moveMapToLocation = useCallback((currentLocation: Location.LocationObject, duration = 900) => {
    mapRef.current?.animateToRegion({
      latitude: currentLocation.coords.latitude,
      longitude: currentLocation.coords.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    }, duration);
  }, []);

  const openAppSettings = () => {
    Linking.openSettings().catch(() => {
      Linking.openURL('app-settings:').catch(() => undefined);
    });
  };

  const refreshDeviceLocation = useCallback(async (shouldMoveMap = true) => {
    if (isLocatingRef.current) return null;
    isLocatingRef.current = true;
    setIsLocating(true);
    setGpsMessage('Ищем ваше местоположение...');

    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        setGpsMessage('Геолокация выключена на телефоне.');
        Alert.alert('GPS', 'Включите геолокацию на телефоне и попробуйте еще раз.');
        return null;
      }

      const permission = await Location.requestForegroundPermissionsAsync();
      const { status, canAskAgain } = permission;
      if (status !== 'granted') {
        setHasLocationPermission(false);
        setGpsMessage('Нет разрешения на геолокацию.');
        Alert.alert(
          'GPS',
          'Разрешите приложению доступ к геолокации в настройках телефона.',
          [
            { text: 'Позже', style: 'cancel' },
            ...(canAskAgain ? [] : [{ text: 'Настройки', onPress: openAppSettings }]),
          ]
        );
        return null;
      }

      setHasLocationPermission(true);

      const lastKnownLocation = await Location.getLastKnownPositionAsync({
        maxAge: 10 * 60 * 1000,
      });

      const currentLocation =
        lastKnownLocation ||
        await withTimeout(Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
          mayShowUserSettingsDialog: true,
        })) ||
        await waitForWatchedLocation();

      if (!currentLocation) {
        setGpsMessage('Не удалось получить координаты.');
        Alert.alert('GPS', 'Не удалось определить местоположение. Выйдите на открытое место, включите точную геолокацию и попробуйте еще раз.');
        return null;
      }

      setLocation(currentLocation);
      setGpsMessage(`Найдено: ${currentLocation.coords.latitude.toFixed(5)}, ${currentLocation.coords.longitude.toFixed(5)}`);

      if (shouldMoveMap) {
        moveMapToLocation(currentLocation, 1000);
      }

      return currentLocation;
    } catch (error) {
      console.log('GPS Fetch Error', error);
      setGpsMessage('Ошибка GPS. Попробуйте еще раз.');
      Alert.alert('GPS', 'Не удалось определить местоположение. Выйдите на открытое место и попробуйте еще раз.');
      return null;
    } finally {
      isLocatingRef.current = false;
      setIsLocating(false);
    }
  }, [moveMapToLocation]);

  // Эффект 1: Загрузка маркеров и перемещение камеры при смене региона
  useEffect(() => {
    const fetchMarkersAndAnimate = async () => {
      try {
        // 1. Запрос в Firebase: берем только места для выбранного региона
        const q = query(
          collection(db, 'places'),
          where('region', '==', selectedRegion)
        );
        const snapshot = await getDocs(q);
        const validPlaces = snapshot.docs
          .map((placeDoc) => normalizePlace(placeDoc.id, placeDoc.data()))
          .filter((place): place is Place => Boolean(place));
        setMarkers(validPlaces);

        // 2. Плавно перемещаем камеру карты к центру выбранного региона
        const targetCoords = REGION_COORDINATES[selectedRegion];
        if (targetCoords && mapRef.current) {
          mapRef.current.animateToRegion(targetCoords, 1200);
        }
      } catch (error) {
        console.error('Ошибка при загрузке маркеров на карту:', error);
      }
    };

    fetchMarkersAndAnimate();
  }, [selectedRegion]);

  // Эффект 2: Асинхронный поиск GPS текущего положения в фоне
  useEffect(() => {
    refreshDeviceLocation(false);
  }, [refreshDeviceLocation]);

  const centerOnUser = async () => {
    if (location) {
      moveMapToLocation(location, 1000);
    } else {
      await refreshDeviceLocation(true);
    }
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        showsUserLocation={hasLocationPermission}
        showsMyLocationButton={false}
        showsCompass={true}
        initialRegion={initialMapRegion}
      >
        {/* ОТРИСОВКА МАРКЕРОВ */}
        {markers.map((place) => (
          <Marker
            key={place.id}
            coordinate={{
              latitude: place.coords.lat,
              longitude: place.coords.lon
            }}
            pinColor="#C9A84C" // Золотой цвет булавок под твой дизайн
          >
            {/* Всплывающее окошко при нажатии на булавку */}
            <Callout 
              onPress={() => router.push(`/screens/place/${place.id}` as any)}
              style={styles.calloutContainer}
            >
              <View style={styles.calloutView}>
                <Text style={styles.calloutTitle}>{place.title}</Text>
                <Text style={styles.calloutCategory}>{place.category}</Text>
                <Text style={styles.calloutLink}>{t('details')} {'->'}</Text>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>

      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={28} color="#C9A84C" />
      </TouchableOpacity>

      <TouchableOpacity style={styles.gpsBtn} onPress={centerOnUser}>
        <Ionicons name={isLocating ? "hourglass" : "locate"} size={28} color="#FFFFFF" />
      </TouchableOpacity>

      {!!gpsMessage && (
        <View style={styles.gpsMessage}>
          <Ionicons name={location ? 'checkmark-circle' : 'information-circle'} size={16} color="#C9A84C" />
          <Text style={styles.gpsMessageText}>{gpsMessage}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D2B2B',
  },
  map: {
    width: '100%',
    height: '100%',
  },
  backBtn: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 20,
    backgroundColor: '#1A3F3F',
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 76, 0.3)',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  gpsBtn: {
    position: 'absolute',
    bottom: 40,
    right: 20,
    backgroundColor: '#C9A84C',
    padding: 16,
    borderRadius: 30,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
  },
  gpsMessage: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 112,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(13,43,43,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.22)',
  },
  gpsMessageText: {
    flex: 1,
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '700',
  },
  // Стили для карточки подсказки над маркером
  calloutContainer: {
    width: 180,
  },
  calloutView: {
    padding: 5,
    alignItems: 'center',
  },
  calloutTitle: {
    fontWeight: 'bold',
    fontSize: 14,
    color: '#0D2B2B',
    textAlign: 'center',
    marginBottom: 2,
  },
  calloutCategory: {
    fontSize: 11,
    color: '#94A3B8',
    marginBottom: 4,
  },
  calloutLink: {
    fontSize: 12,
    color: '#C9A84C',
    fontWeight: '600',
  }
});
