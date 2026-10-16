import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { translate, type TranslationKey } from '../../constants/i18n';
import { useLanguageStore } from '../../store/languageStore';

// 📚 Локальная база фраз (работает без интернета)
// Чтобы добавить новое слово, просто скопируй строчку и поменяй текст!
const PHRASES_DATA = [
  { id: '1', category: 'Базовые', ru: 'Здравствуйте', kk: 'Сәлеметсіз бе', tr: 'Sa-lemet-siz be' },
  { id: '2', category: 'Базовые', ru: 'Спасибо', kk: 'Рақмет', tr: 'Rakh-met' },
  { id: '3', category: 'Базовые', ru: 'До свидания', kk: 'Сау болыңыз', tr: 'Sau bo-ly-nyz' },
  { id: '4', category: 'Базовые', ru: 'Да / Нет', kk: 'Иә / Жоқ', tr: 'Ia / Zhok' },
  { id: '15', category: 'Базовые', ru: 'Извините', kk: 'Кешіріңіз', tr: 'Ke-shi-ri-niz' },
  { id: '16', category: 'Базовые', ru: 'Пожалуйста', kk: 'Өтінемін', tr: 'O-ti-ne-min' },
  { id: '17', category: 'Базовые', ru: 'Я не понимаю', kk: 'Мен түсінбеймін', tr: 'Men tu-sin-bey-min' },

  { id: '5', category: 'Еда', ru: 'Счет, пожалуйста', kk: 'Есепшот әкеліңізші', tr: 'E-sep-shot a-ke-li-niz-shi' },
  { id: '6', category: 'Еда', ru: 'Вода без газа', kk: 'Газсыз су', tr: 'Gaz-syz su' },
  { id: '7', category: 'Еда', ru: 'Очень вкусно', kk: 'Өте дәмді', tr: 'O-te dam-di' },
  { id: '8', category: 'Еда', ru: 'Где здесь ресторан?', kk: 'Мұнда мейрамхана қайда?', tr: 'Mun-da mey-ram-kha-na qay-da?' },
  { id: '18', category: 'Еда', ru: 'Можно оплатить картой?', kk: 'Картамен төлеуге бола ма?', tr: 'Kar-ta-men to-leu-ge bo-la ma?' },
  { id: '19', category: 'Еда', ru: 'Где туалет?', kk: 'Дәретхана қайда?', tr: 'Da-ret-kha-na qay-da?' },

  { id: '9', category: 'Транспорт', ru: 'Остановите здесь', kk: 'Осында тоқтатыңыз', tr: 'O-syn-da toq-ta-ty-nyz' },
  { id: '10', category: 'Транспорт', ru: 'Сколько стоит?', kk: 'Қанша тұрады?', tr: 'Qan-sha tu-ra-dy?' },
  { id: '11', category: 'Транспорт', ru: 'Прямо / Направо / Налево', kk: 'Тура / Оңға / Солға', tr: 'Tu-ra / On-ga / Sol-ga' },
  { id: '20', category: 'Транспорт', ru: 'Мне нужен вокзал', kk: 'Маған вокзал керек', tr: 'Ma-ghan vok-zal ke-rek' },
  { id: '21', category: 'Транспорт', ru: 'Когда отправление?', kk: 'Қашан жүреді?', tr: 'Qa-shan zhu-re-di?' },

  { id: '12', category: 'SOS', ru: 'Мне нужна помощь', kk: 'Маған көмек керек', tr: 'Ma-ghan ko-mek ke-rek' },
  { id: '13', category: 'SOS', ru: 'Вызовите скорую', kk: 'Жедел жәрдем шақырыңыз', tr: 'Zhe-del zhar-dem sha-qy-ry-nyz' },
  { id: '14', category: 'SOS', ru: 'Я заблудился', kk: 'Мен адасып кеттім', tr: 'Men a-da-syp ket-tim' },
  { id: '22', category: 'SOS', ru: 'Мне нужен врач', kk: 'Маған дәрігер керек', tr: 'Ma-ghan da-ri-ger ke-rek' },
  { id: '23', category: 'SOS', ru: 'Позвоните в полицию', kk: 'Полицияға қоңырау шалыңыз', tr: 'Po-li-tsi-ya-gha qon-y-rau sha-ly-nyz' },
];

const CATEGORIES = [
  { value: 'Все', titleKey: 'all' },
  { value: 'Базовые', titleKey: 'basics' },
  { value: 'Еда', titleKey: 'food' },
  { value: 'Транспорт', titleKey: 'transport' },
  { value: 'SOS', titleKey: 'sos' },
];

export default function PhrasebookScreen() {
  const language = useLanguageStore((state) => state.language);
  const t = (key: TranslationKey) => translate(key, language);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Все');

  // Умный фильтр: ищет по русской фразе, казахскому переводу и транскрипции.
  const filteredPhrases = PHRASES_DATA.filter((item) => {
    const matchCategory = selectedCategory === 'Все' || item.category === selectedCategory;
    const query = searchQuery.trim().toLowerCase();
    const matchSearch = !query || [item.ru, item.kk, item.tr].some((value) => value.toLowerCase().includes(query));
    return matchCategory && matchSearch;
  });

  return (
    <SafeAreaView style={styles.container}>
      
      {/* Шапка и Поиск */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('phrasebook')}</Text>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#94A3B8" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('phraseSearch')}
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Горизонтальный скролл с категориями */}
      <View style={styles.categoriesWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesContainer}>
          {CATEGORIES.map((cat, index) => (
            <TouchableOpacity 
              key={index} 
              style={[styles.categoryBtn, selectedCategory === cat.value && styles.categoryBtnActive]}
              onPress={() => setSelectedCategory(cat.value)}
            >
              <Text style={[styles.categoryText, selectedCategory === cat.value && styles.categoryTextActive]}>
                {t(cat.titleKey as TranslationKey)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Список фраз */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.listContainer}>
        {filteredPhrases.length > 0 ? (
          filteredPhrases.map((phrase) => (
            <View key={phrase.id} style={styles.phraseCard}>
              {/* Русская фраза */}
              <Text style={styles.ruText}>{phrase.ru}</Text>
              
              <View style={styles.divider} />
              
              {/* Казахский перевод и транскрипция */}
              <View style={styles.translationRow}>
                <Ionicons name="language" size={20} color="#C9A84C" style={styles.translateIcon} />
                <View style={styles.translationTexts}>
                  <Text style={styles.kkText}>{phrase.kk}</Text>
                  <Text style={styles.trLabel}>{t('transcription')}</Text>
                  <Text style={styles.trText}>{phrase.tr}</Text>
                </View>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={48} color="#1A3F3F" />
            <Text style={styles.emptyText}>{t('phraseNotFound')}</Text>
          </View>
        )}
      </ScrollView>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D2B2B', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  
  header: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 15 },
  
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A3F3F', borderRadius: 16, paddingHorizontal: 15, height: 50, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.05)' },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, color: '#FFFFFF', fontSize: 16 },
  
  categoriesWrapper: { height: 60, justifyContent: 'center' },
  categoriesContainer: { paddingHorizontal: 15, alignItems: 'center' },
  categoryBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, backgroundColor: '#1A3F3F', marginHorizontal: 5, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.05)' },
  categoryBtnActive: { backgroundColor: '#C9A84C', borderColor: '#C9A84C' },
  categoryText: { color: '#94A3B8', fontSize: 15, fontWeight: '600' },
  categoryTextActive: { color: '#0D2B2B', fontWeight: 'bold' },
  
  listContainer: { padding: 20, paddingBottom: 40 },
  
  phraseCard: { backgroundColor: '#1A3F3F', borderRadius: 20, padding: 20, marginBottom: 15, borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.15)' },
  ruText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', marginBottom: 12 },
  divider: { height: 1, backgroundColor: 'rgba(255, 255, 255, 0.05)', marginBottom: 12 },
  
  translationRow: { flexDirection: 'row', alignItems: 'flex-start' },
  translateIcon: { marginRight: 12, marginTop: 2 },
  translationTexts: { flex: 1 },
  kkText: { color: '#C9A84C', fontSize: 18, fontWeight: 'bold', marginBottom: 4 },
  trLabel: { color: '#64748B', fontSize: 11, fontWeight: '800', textTransform: 'uppercase', marginTop: 4, marginBottom: 3 },
  trText: { color: '#CBD5E1', fontSize: 15, fontStyle: 'italic', lineHeight: 20 },
  
  emptyContainer: { alignItems: 'center', marginTop: 50 },
  emptyText: { color: '#94A3B8', fontSize: 16, marginTop: 10 },
});
