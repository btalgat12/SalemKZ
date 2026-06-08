import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import MapView from 'react-native-maps';

// Дефолтные координаты на случай, если GPS отключен
const FALLBACK_REGION = {
  latitude: 43.6481,
  longitude: 51.1706,
  latitudeDelta: 0.1,
  longitudeDelta: 0.1,
};

export default function MapsScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);

  useEffect(() => {
    // Асинхронный поиск GPS в фоне (не блокирует отрисовку карты)
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          console.log('GPS Permission denied');
          return;
        }

        const currentLocation = await Location.getLastKnownPositionAsync({});
        if (currentLocation) {
          setLocation(currentLocation);
          // Плавно перелетаем к найденной точке
          mapRef.current?.animateToRegion({
            latitude: currentLocation.coords.latitude,
            longitude: currentLocation.coords.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }, 1000);
        }
      } catch (error) {
        console.log('GPS Fetch Error', error);
      }
    })();
  }, []);

  const centerOnUser = () => {
    if (location && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 1000);
    } else {
      Alert.alert('Поиск...', 'Сигнал GPS еще не найден. Убедитесь, что геоданные включены в шторке телефона.');
    }
  };

  return (
    <View style={styles.container}>
      {/* Карта загружается мгновенно */}
      <MapView
        ref={mapRef}
        style={styles.map}
        showsUserLocation={true}
        showsMyLocationButton={false}
        showsCompass={true}
        initialRegion={FALLBACK_REGION}
      />

      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={28} color="#1E293B" />
      </TouchableOpacity>

      <TouchableOpacity style={styles.gpsBtn} onPress={centerOnUser}>
        <Ionicons name="locate" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  map: {
    width: '100%',
    height: '100%',
  },
  backBtn: {
    position: 'absolute',
    top: 50,
    left: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    padding: 10,
    borderRadius: 20,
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
    backgroundColor: '#3B82F6',
    padding: 16,
    borderRadius: 30,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
  },
});