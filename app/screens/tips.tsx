import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
// Импортируем Firebase
import { collection, getDocs, query, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Image, LayoutAnimation, Platform,
  SafeAreaView, ScrollView, StatusBar, StyleSheet,
  Text, TouchableOpacity, UIManager, View
} from 'react-native';
import { translate } from '../../constants/i18n';
import { db } from '../../firebaseConfig';

// Импортируем хранилище
import { useLanguageStore } from '../../store/languageStore';
import { useRegionStore } from '../../store/regionStore';

// Включаем анимацию для Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Описываем структуру данных, которую ждем из базы
interface TipItem {
  subtitle: string;
  content: string;
}

interface TipSection {
  id: string;
  title: string;
  icon: string;
  category?: string;
  items: TipItem[];
  region: string;
}

const TIP_CATEGORIES = [
  { id: 'all', label: 'Все', icon: 'apps' },
  { id: 'trip', label: 'Поездка', icon: 'car' },
  { id: 'spiritual', label: 'Духовные места', icon: 'sparkles' },
  { id: 'nature', label: 'Природа', icon: 'leaf' },
  { id: 'food', label: 'Кухня', icon: 'restaurant' },
  { id: 'medicine', label: 'Первая помощь', icon: 'medkit' },
];

export default function TipsScreen() {
  const router = useRouter();
  const language = useLanguageStore((state) => state.language);
  const t = (key: Parameters<typeof translate>[0], params?: Record<string, string | number>) => translate(key, language, params);
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState('all');
  
  // Новые состояния для данных из БД
  const [tips, setTips] = useState<TipSection[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Вытаскиваем выбранный регион
  const { selectedRegion } = useRegionStore();

  // Загружаем данные при открытии экрана или смене региона
  useEffect(() => {
    const fetchTips = async () => {
      try {
        setIsLoading(true);
        const q = query(
          collection(db, 'tips'),
          where('region', '==', selectedRegion)
        );
        const snapshot = await getDocs(q);
        const data = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as TipSection[];
        
        setTips(data);
      } catch (error) {
        console.error('Ошибка загрузки советов:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTips();
  }, [selectedRegion]);

  const toggleSection = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedSection(expandedSection === id ? null : id);
  };

  const filteredTips = tips.filter((section) => activeCategory === 'all' || section.category === activeCategory);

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
          <Text style={styles.headerTitle}>{t('tipsTitle')}</Text>
          <View style={{ width: 40 }} />
        </View>

        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color="#C9A84C" />
            <Text style={styles.loadingText}>{t('askingLocals')}</Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Динамический текст описания */}
            <Text style={styles.pageDescription}>
              {t('tipsDescription', { region: selectedRegion })}
            </Text>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
              {TIP_CATEGORIES.map((category) => (
                <TouchableOpacity
                  key={category.id}
                  style={[styles.categoryBtn, activeCategory === category.id && styles.categoryBtnActive]}
                  onPress={() => setActiveCategory(category.id)}
                >
                  <Ionicons
                    name={category.icon as any}
                    size={18}
                    color={activeCategory === category.id ? '#0D2B2B' : '#94A3B8'}
                  />
                  <Text style={[styles.categoryText, activeCategory === category.id && styles.categoryTextActive]}>
                    {category.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {filteredTips.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="book-outline" size={64} color="#1A3F3F" />
                <Text style={styles.emptyText}>
                  {t('noTips', { region: selectedRegion })}
                </Text>
              </View>
            ) : (
              filteredTips.map((section) => {
                const isExpanded = expandedSection === section.id;
                const categoryLabel = TIP_CATEGORIES.find((item) => item.id === section.category)?.label;
                return (
                  <View key={section.id} style={styles.sectionContainer}>
                    <TouchableOpacity 
                      style={styles.accordionHeader} 
                      onPress={() => toggleSection(section.id)}
                      activeOpacity={0.8}
                    >
                      <View style={styles.headerLeft}>
                        <View style={styles.iconBox}>
                          <Ionicons name={section.icon as any} size={24} color="#C9A84C" />
                        </View>
                        <View style={styles.titleBox}>
                          <Text style={styles.sectionTitle}>{section.title}</Text>
                          {!!categoryLabel && <Text style={styles.categoryBadge}>{categoryLabel}</Text>}
                        </View>
                      </View>
                      <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={24} color="#C9A84C" />
                    </TouchableOpacity>

                    {isExpanded && (
                      <View style={styles.accordionContent}>
                        {section.items && section.items.map((item, index) => (
                          <View key={index} style={styles.contentBlock}>
                            <Text style={styles.contentSubtitle}>{item.subtitle}</Text>
                            <Text style={styles.contentText}>{item.content}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })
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
  scrollContent: { padding: 20, paddingBottom: 40 },
  pageDescription: { color: '#94A3B8', fontSize: 16, lineHeight: 24, marginBottom: 24, textAlign: 'center' },
  categoryScroll: { gap: 10, paddingBottom: 18 },
  categoryBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(26, 63, 63, 0.8)', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  categoryBtnActive: { backgroundColor: '#C9A84C', borderColor: '#C9A84C' },
  categoryText: { color: '#94A3B8', fontSize: 14, fontWeight: '800' },
  categoryTextActive: { color: '#0D2B2B' },
  
  // Добавлены стили для загрузки и пустого состояния
  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: '#94A3B8', fontSize: 15 },
  emptyContainer: { alignItems: 'center', marginTop: 40, paddingHorizontal: 20 },
  emptyText: { color: '#94A3B8', fontSize: 16, textAlign: 'center', marginTop: 16, lineHeight: 24 },

  sectionContainer: { backgroundColor: 'rgba(26, 63, 63, 0.8)', borderRadius: 16, marginBottom: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.2)' },
  accordionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  iconBox: { width: 44, height: 44, borderRadius: 12, backgroundColor: 'rgba(201, 168, 76, 0.15)', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  titleBox: { flex: 1, gap: 5 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF', flex: 1 },
  categoryBadge: { color: '#C9A84C', fontSize: 12, fontWeight: '800' },
  accordionContent: { paddingHorizontal: 16, paddingBottom: 16, borderTopWidth: 1, borderTopColor: 'rgba(201, 168, 76, 0.2)', paddingTop: 16 },
  contentBlock: { marginBottom: 16 },
  contentSubtitle: { fontSize: 16, fontWeight: 'bold', color: '#C9A84C', marginBottom: 6 },
  contentText: { fontSize: 15, color: '#E2E8F0', lineHeight: 22 },
});
