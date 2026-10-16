import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Platform, SafeAreaView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { translate } from '../../constants/i18n';
import { useLanguageStore } from '../../store/languageStore';

export default function SosScreen() {
  const router = useRouter();
  const language = useLanguageStore((state) => state.language);
  const t = (key: Parameters<typeof translate>[0], params?: Record<string, string | number>) => translate(key, language, params);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Нет доступа к геопозиции. Разрешите доступ в настройках телефона.');
        setLoading(false);
        return;
      }

      try {
        let currentLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Highest
        });
        setLocation(currentLocation);
      } catch {
        setErrorMsg('Не удалось получить координаты. Проверьте включен ли GPS.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleCall112 = () => {
    Linking.openURL('tel:112');
  };

  const handleSendSMS = async () => {
    if (!location) {
      Alert.alert(t('error'), 'Координаты еще не определены.');
      return;
    }
    
    const lat = location.coords.latitude.toFixed(6);
    const lon = location.coords.longitude.toFixed(6);
    const message = `SOS! Мне нужна помощь. Мои текущие координаты: Широта ${lat}, Долгота ${lon}. https://maps.google.com/?q=${lat},${lon}`;
    
    // Формирование ссылки для SMS (отличается для iOS и Android)
    const separator = Platform.OS === 'ios' ? '&' : '?';
    const url = `sms:${separator}body=${encodeURIComponent(message)}`;

    try {
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        Alert.alert(t('error'), 'Не удалось открыть приложение для СМС.');
      }
    } catch {
      Alert.alert(t('error'), 'Произошла ошибка при попытке отправить СМС.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Шапка */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('emergencyHelp')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.warningIconCircle}>
          <Ionicons name="warning" size={60} color="#EF4444" />
        </View>
        
        <Text style={styles.title}>{t('rescueService')}</Text>
        <Text style={styles.description}>
          {t('sosDescription')}
        </Text>

        {/* Блок координат */}
        <View style={styles.gpsCard}>
          <View style={styles.gpsHeader}>
            <Ionicons name="location" size={20} color="#3B82F6" />
            <Text style={styles.gpsTitle}>{t('yourCoords')}</Text>
          </View>
          
          {loading ? (
            <ActivityIndicator size="small" color="#3B82F6" style={{ marginTop: 10 }} />
          ) : errorMsg ? (
            <Text style={styles.errorText}>{errorMsg}</Text>
          ) : location ? (
            <View style={styles.coordsContainer}>
              <Text style={styles.coordText}>{t('latitude')}: {location.coords.latitude.toFixed(6)}</Text>
              <Text style={styles.coordText}>{t('longitude')}: {location.coords.longitude.toFixed(6)}</Text>
              <Text style={styles.accuracyText}>{t('accuracyMeters', { meters: Math.round(location.coords.accuracy || 0) })}</Text>
            </View>
          ) : null}
        </View>

        {/* Кнопки действий */}
        <TouchableOpacity style={styles.callBtn} onPress={handleCall112} activeOpacity={0.8}>
          <Ionicons name="call" size={24} color="#FFFFFF" />
          <Text style={styles.callBtnText}>{t('call112')}</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.smsBtn, (!location || loading) && styles.btnDisabled]} 
          onPress={handleSendSMS} 
          disabled={!location || loading}
          activeOpacity={0.8}
        >
          <Ionicons name="chatbubble-ellipses" size={24} color="#FFFFFF" />
          <Text style={styles.smsBtnText}>{t('sendSms')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15 },
  backBtn: { padding: 8, backgroundColor: '#1E293B', borderRadius: 12 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF' },
  
  content: { flex: 1, padding: 24, alignItems: 'center' },
  warningIconCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#EF444420', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  
  title: { fontSize: 24, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 12 },
  description: { fontSize: 15, color: '#94A3B8', textAlign: 'center', lineHeight: 22, marginBottom: 30 },

  gpsCard: { width: '100%', backgroundColor: '#1E293B', borderRadius: 16, padding: 20, marginBottom: 30, borderWidth: 1, borderColor: '#334155' },
  gpsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 8 },
  gpsTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  errorText: { color: '#EF4444', fontSize: 14, marginTop: 8 },
  coordsContainer: { backgroundColor: '#0F172A', padding: 16, borderRadius: 12, gap: 6 },
  coordText: { color: '#10B981', fontSize: 18, fontWeight: 'bold', letterSpacing: 1 },
  accuracyText: { color: '#64748B', fontSize: 12, marginTop: 4 },

  callBtn: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#EF4444', paddingVertical: 18, borderRadius: 16, marginBottom: 16, gap: 12 },
  callBtnText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },

  smsBtn: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#3B82F6', paddingVertical: 18, borderRadius: 16, gap: 12 },
  btnDisabled: { opacity: 0.5 },
  smsBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
});
