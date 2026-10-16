import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
// Добавляем импорты Firebase
import { collection, getDocs, query, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { translate, type TranslationKey } from '../../constants/i18n';
import { db } from '../../firebaseConfig';

// Подключаем хранилище региона
import { useLanguageStore } from '../../store/languageStore';
import { useRegionStore } from '../../store/regionStore';

// Экстренные номера оставляем в коде, так как они едины для всего РК (112, 102, 103)
const EMERGENCY_NUMBERS = [
  { nameKey: 'unifiedRescue', number: '112', color: '#EF4444' },
  { nameKey: 'police', number: '102', color: '#3B82F6' },
  { nameKey: 'ambulance', number: '103', color: '#10B981' },
];

interface LawItem {
  id: string;
  icon: string;
  title: string;
  content: string;
  type: 'global' | 'regional';
  region?: string;
}

export default function GovScreen() {
  const router = useRouter();
  const language = useLanguageStore((state) => state.language);
  const t = (key: TranslationKey, params?: Record<string, string | number>) => translate(key, language, params);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  
  // Разделяем состояние на общие и региональные законы
  const [globalLaws, setGlobalLaws] = useState<LawItem[]>([]);
  const [regionalLaws, setRegionalLaws] = useState<LawItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Получаем выбранный регион
  const { selectedRegion } = useRegionStore();

  useEffect(() => {
    const fetchLaws = async () => {
      try {
        setIsLoading(true);
        
        // 1. Запрашиваем общие законы РК (type === 'global')
        const qGlobal = query(collection(db, 'gov'), where('type', '==', 'global'));
        
        // 2. Запрашиваем местные правила выбранного региона
        const qRegional = query(
          collection(db, 'gov'), 
          where('type', '==', 'regional'),
          where('region', '==', selectedRegion)
        );

        // Запускаем оба запроса параллельно для скорости
        const [globalSnapshot, regionalSnapshot] = await Promise.all([
          getDocs(qGlobal),
          getDocs(qRegional)
        ]);

        setGlobalLaws(globalSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as LawItem)));
        setRegionalLaws(regionalSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as LawItem)));

      } catch (error) {
        console.error("Ошибка при загрузке законов: ", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchLaws();
  }, [selectedRegion]); // Обновляем при смене города

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const callNumber = (phone: string) => {
    Linking.openURL(`tel:${phone}`);
  };

  // Функция для отрисовки "аккордеона", чтобы не дублировать код
  const renderAccordion = (item: LawItem) => {
    const isExpanded = expandedId === item.id;
    return (
      <View key={item.id} style={styles.accordionContainer}>
        <TouchableOpacity 
          style={styles.accordionHeader} 
          activeOpacity={0.7}
          onPress={() => toggleExpand(item.id)}
        >
          <View style={styles.accordionTitleRow}>
            <Ionicons name={item.icon as any} size={24} color="#C9A84C" style={styles.accordionIcon} />
            <Text style={styles.accordionTitle}>{item.title}</Text>
          </View>
          <Ionicons name={isExpanded ? "chevron-up" : "chevron-down"} size={24} color="#C9A84C" />
        </TouchableOpacity>
        
        {isExpanded && (
          <View style={styles.accordionContent}>
            <Text style={styles.accordionText}>{item.content}</Text>
          </View>
        )}
      </View>
    );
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
        {/* Шапка */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('govTitle')}</Text>
          <View style={{ width: 40 }} /> 
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <TouchableOpacity 
            style={styles.registrationBtn} 
            activeOpacity={0.8} 
            onPress={() => console.log('Функция регистрации иностранца в разработке')}
          >
            <Ionicons name="document-text" size={24} color="#0D2B2B" />
            <Text style={styles.registrationBtnText}>{t('guestRegistration')}</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>{t('emergencyServices')}</Text>
          <View style={styles.emergencyContainer}>
            {EMERGENCY_NUMBERS.map((item, index) => (
              <TouchableOpacity key={index} style={styles.emergencyCard} onPress={() => callNumber(item.number)}>
                <View style={[styles.phoneIconBox, { backgroundColor: `${item.color}20` }]}>
                  <Ionicons name="call" size={24} color={item.color} />
                </View>
                <View style={styles.emergencyTextContainer}>
                  <Text style={styles.emergencyName}>{t(item.nameKey as TranslationKey)}</Text>
                  <Text style={[styles.emergencyNumber, { color: item.color }]}>{item.number}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#C9A84C" />
              <Text style={styles.loadingText}>{t('loadingRules')}</Text>
            </View>
          ) : (
            <>
              {/* БЛОК 1: ОБЩИЕ ЗАКОНЫ */}
              {globalLaws.length > 0 && (
                <>
                  <Text style={styles.sectionTitle}>{t('generalRules')}</Text>
                  {globalLaws.map(renderAccordion)}
                </>
              )}

              {/* БЛОК 2: РЕГИОНАЛЬНЫЕ ПРАВИЛА */}
              <View style={styles.regionalSection}>
                <Text style={styles.sectionTitle}>{t('regionalFeatures', { region: selectedRegion })}</Text>
                {regionalLaws.length > 0 ? (
                  regionalLaws.map(renderAccordion)
                ) : (
                  <View style={styles.emptyRegional}>
                    <Ionicons name="shield-checkmark-outline" size={32} color="#94A3B8" />
                    <Text style={styles.emptyRegionalText}>
                      {t('noRegionalRules')}
                    </Text>
                  </View>
                )}
              </View>
            </>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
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
  scrollContent: { padding: 20 },
  registrationBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#C9A84C', paddingVertical: 16, borderRadius: 16, marginBottom: 30, gap: 10 },
  registrationBtnText: { color: '#0D2B2B', fontSize: 16, fontWeight: 'bold' },
  sectionTitle: { color: '#C9A84C', fontSize: 16, fontWeight: 'bold', marginBottom: 16, textTransform: 'uppercase', letterSpacing: 1 },
  emergencyContainer: { marginBottom: 35, gap: 12 },
  emergencyCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(26, 63, 63, 0.7)', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.2)' },
  phoneIconBox: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  emergencyTextContainer: { flex: 1 },
  emergencyName: { color: '#94A3B8', fontSize: 14, fontWeight: '600', marginBottom: 4 },
  emergencyNumber: { fontSize: 22, fontWeight: 'bold' },
  
  loadingContainer: { alignItems: 'center', paddingVertical: 40 },
  loadingText: { color: '#94A3B8', marginTop: 12, fontSize: 15 },

  regionalSection: { marginTop: 25 },
  emptyRegional: { alignItems: 'center', padding: 20, backgroundColor: 'rgba(26, 63, 63, 0.4)', borderRadius: 16, borderWidth: 1, borderColor: 'dashed', borderStyle: 'dashed' },
  emptyRegionalText: { color: '#94A3B8', textAlign: 'center', marginTop: 10, lineHeight: 20 },

  accordionContainer: { backgroundColor: 'rgba(26, 63, 63, 0.7)', borderRadius: 16, marginBottom: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.2)' },
  accordionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  accordionTitleRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  accordionIcon: { marginRight: 12 },
  accordionTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', flex: 1, paddingRight: 10 },
  accordionContent: { padding: 16, paddingTop: 0, borderTopWidth: 1, borderTopColor: 'rgba(201, 168, 76, 0.2)', marginTop: 8 },
  accordionText: { color: '#E2E8F0', fontSize: 15, lineHeight: 24 },
});
