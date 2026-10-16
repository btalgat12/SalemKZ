import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { REGIONS_KZ } from '../../constants/data';
import { translate } from '../../constants/i18n';
import { useReferenceOptions } from '../../hooks/use-reference-options';

// Импортируем наше хранилище (проверь путь, если папка store лежит в корне)
import { useLanguageStore } from '../../store/languageStore';
import { useRegionStore } from '../../store/regionStore';

export default function HomeScreen() {
  const router = useRouter();
  const language = useLanguageStore((state) => state.language);
  const t = (key: Parameters<typeof translate>[0], params?: Record<string, string | number>) => translate(key, language, params);
  const { options: regionOptions } = useReferenceOptions('regions', REGIONS_KZ);
  const [userName, setUserName] = useState('');
  
  // Добавляем состояние для показа/скрытия модального окна
  const [isModalVisible, setModalVisible] = useState(false);
  
  // Вытаскиваем текущий регион и функцию из Zustand
  const { selectedRegion, setRegion } = useRegionStore();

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

  // Функция для выбора региона и закрытия окна
  const handleSelectRegion = (region: string) => {
    setRegion(region);
    setModalVisible(false);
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
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={true}>
          
          {/* ОБНОВЛЕННАЯ ШАПКА */}
          <View style={styles.header}>
            <Text style={styles.greeting}>
              {userName ? `${t('welcomeUser', { name: userName })} 👋` : `${t('welcome')} 👋`}
            </Text>
            
            {/* Кликабельный выбор региона */}
            <TouchableOpacity 
              activeOpacity={0.7} 
              onPress={() => setModalVisible(true)}
              style={styles.regionSelector}
            >
              <Ionicons name="location-sharp" size={18} color="#C9A84C" />
              <Text style={styles.subtitle}>{t('yourGuide', { region: selectedRegion })}</Text>
              <Ionicons name="chevron-down" size={16} color="#94A3B8" style={{marginLeft: 4}} />
            </TouchableOpacity>
          </View>

          {/* Экстренная помощь */}
          <TouchableOpacity style={styles.sosCard} activeOpacity={0.9} onPress={() => router.push('/screens/sos' as any)}>
            <View style={styles.sosIconContainer}><Ionicons name="warning" size={32} color="#FFFFFF" /></View>
            <View style={styles.sosTextContainer}>
              <Text style={styles.sosTitle}>{t('emergencySos')}</Text>
              <Text style={styles.sosSubtitle}>{t('emergencySosSubtitle')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>{t('guideMenu')}</Text>

          {/* Сетка модулей */}
          <View style={styles.grid}>
            <TouchableOpacity style={styles.gridItem} activeOpacity={0.8} onPress={() => router.push('/screens/attractions' as any)}>
              <View style={styles.iconBox}><Ionicons name="image" size={32} color="#C9A84C" /></View>
              <Text style={styles.itemTitle}>{t('attractions')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.gridItem} activeOpacity={0.8} onPress={() => router.push('/screens/phrasebook' as any)}>
              <View style={styles.iconBox}><Ionicons name="chatbubbles" size={32} color="#C9A84C" /></View>
              <Text style={styles.itemTitle}>{t('phrasebook')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.gridItem} activeOpacity={0.8} onPress={() => router.push('/screens/gov' as any)}>
              <View style={styles.iconBox}><Ionicons name="document-text" size={32} color="#C9A84C" /></View>
              <Text style={styles.itemTitle}>{t('laws')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.gridItem} activeOpacity={0.8} onPress={() => router.push('/screens/maps' as any)}>
              <View style={styles.iconBox}><Ionicons name="map" size={32} color="#C9A84C" /></View>
              <Text style={styles.itemTitle}>{t('regionMap')}</Text>
            </TouchableOpacity>
          </View>

          {/* Широкие панели */}
          <TouchableOpacity style={styles.wideCard} activeOpacity={0.8} onPress={() => router.push('/screens/tips' as any)}>
            <View style={styles.wideIconBox}><Ionicons name="book" size={28} color="#C9A84C" /></View>
            <View style={styles.wideTextContainer}>
              <Text style={styles.wideTitle}>{t('tipsTitle')}</Text>
              <Text style={styles.wideSubtitle}>{t('tipsSubtitle')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.wideCard} activeOpacity={0.8} onPress={() => router.push('/screens/services' as any)}>
            <View style={styles.wideIconBox}><Ionicons name="storefront" size={28} color="#C9A84C" /></View>
            <View style={styles.wideTextContainer}>
              <Text style={styles.wideTitle}>{t('servicesTitle')}</Text>
              <Text style={styles.wideSubtitle}>{t('servicesSubtitle')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#94A3B8" />
          </TouchableOpacity>

        </ScrollView>
      </SafeAreaView>

      {/* МОДАЛЬНОЕ ОКНО ДЛЯ ВЫБОРА РЕГИОНА */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={isModalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('chooseRegion')}</Text>
            
            <FlatList
              data={regionOptions}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={[
                    styles.regionItem,
                    selectedRegion === item && styles.regionItemActive
                  ]}
                  onPress={() => handleSelectRegion(item)}
                >
                  <Text style={[
                    styles.regionItemText,
                    selectedRegion === item && styles.regionItemTextActive
                  ]}>
                    {item}
                  </Text>
                  {selectedRegion === item && (
                    <Ionicons name="checkmark-circle" size={24} color="#C9A84C" />
                  )}
                </TouchableOpacity>
              )}
            />

            <TouchableOpacity 
              style={styles.closeButton} 
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.closeButtonText}>{t('close')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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
  
  // Новые стили для селектора в шапке
  regionSelector: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(26, 63, 63, 0.5)', alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.3)' },
  subtitle: { fontSize: 16, color: '#94A3B8', marginLeft: 6 },
  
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

  // Стили для модального окна выбора региона
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.7)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', backgroundColor: '#1A3F3F', borderRadius: 24, padding: 20, maxHeight: '80%', borderWidth: 1, borderColor: '#C9A84C' },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 20, textAlign: 'center' },
  regionItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255, 255, 255, 0.1)' },
  regionItemActive: { backgroundColor: 'rgba(201, 168, 76, 0.1)', borderRadius: 12, paddingHorizontal: 10, borderBottomWidth: 0 },
  regionItemText: { fontSize: 18, color: '#94A3B8' },
  regionItemTextActive: { color: '#C9A84C', fontWeight: 'bold' },
  closeButton: { marginTop: 20, paddingVertical: 15, backgroundColor: 'rgba(255, 255, 255, 0.1)', borderRadius: 16, alignItems: 'center' },
  closeButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' }
});
