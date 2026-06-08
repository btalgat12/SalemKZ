import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

// 📚 Локальная база фраз (работает без интернета)
// Чтобы добавить новое слово, просто скопируй строчку и поменяй текст!
const PHRASES_DATA = [
  { id: '1', category: 'Базовые', ru: 'Здравствуйте', kk: 'Сәлеметсіз бе', tr: 'Сә-ле-мет-сіз бе' },
  { id: '2', category: 'Базовые', ru: 'Спасибо', kk: 'Рақмет', tr: 'Рах-мет' },
  { id: '3', category: 'Базовые', ru: 'До свидания', kk: 'Сау болыңыз', tr: 'Сау бо-лы-ңыз' },
  { id: '4', category: 'Базовые', ru: 'Да / Нет', kk: 'Иә / Жоқ', tr: 'Ия / Жок' },
  
  { id: '5', category: 'Еда', ru: 'Счет, пожалуйста', kk: 'Есепшот әкеліңізші', tr: 'Е-сеп-шот ә-ке-лі-ңіз-ші' },
  { id: '6', category: 'Еда', ru: 'Вода без газа', kk: 'Газсыз су', tr: 'Газ-сыз су' },
  { id: '7', category: 'Еда', ru: 'Очень вкусно', kk: 'Өте дәмді', tr: 'Ө-те дәм-ді' },
  { id: '8', category: 'Еда', ru: 'Где здесь ресторан?', kk: 'Мұнда мейрамхана қайда?', tr: 'Мұн-да мей-рам-ха-на қай-да?' },
  
  { id: '9', category: 'Транспорт', ru: 'Остановите здесь', kk: 'Осында тоқтатыңыз', tr: 'О-сын-да тоқ-та-ты-ңыз' },
  { id: '10', category: 'Транспорт', ru: 'Сколько стоит?', kk: 'Қанша тұрады?', tr: 'Қан-ша тұ-ра-ды?' },
  { id: '11', category: 'Транспорт', ru: 'Прямо / Направо / Налево', kk: 'Тура / Оңға / Солға', tr: 'Ту-ра / Оң-ға / Сол-ға' },
  
  { id: '12', category: 'SOS', ru: 'Мне нужна помощь', kk: 'Маған көмек керек', tr: 'Ма-ған кө-мек ке-рек' },
  { id: '13', category: 'SOS', ru: 'Вызовите скорую', kk: 'Жедел жәрдем шақырыңыз', tr: 'Же-дел жәр-дем ша-қы-ры-ңыз' },
  { id: '14', category: 'SOS', ru: 'Я заблудился', kk: 'Мен адасып кеттім', tr: 'Мен а-да-сып кет-тім' },
];

const CATEGORIES = ['Все', 'Базовые', 'Еда', 'Транспорт', 'SOS'];

export default function PhrasebookScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Все');

  // Умный фильтр: ищет и по выбранной категории, и по введенному тексту (на русском)
  const filteredPhrases = PHRASES_DATA.filter((item) => {
    const matchCategory = selectedCategory === 'Все' || item.category === selectedCategory;
    const matchSearch = item.ru.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  return (
    <SafeAreaView style={styles.container}>
      
      {/* Шапка и Поиск */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Разговорник</Text>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#94A3B8" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Поиск фразы на русском..."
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
              style={[styles.categoryBtn, selectedCategory === cat && styles.categoryBtnActive]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.categoryText, selectedCategory === cat && styles.categoryTextActive]}>
                {cat}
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
                  <Text style={styles.trText}>{phrase.tr}</Text>
                </View>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={48} color="#1A3F3F" />
            <Text style={styles.emptyText}>Фраза не найдена</Text>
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
  trText: { color: '#94A3B8', fontSize: 14, fontStyle: 'italic' },
  
  emptyContainer: { alignItems: 'center', marginTop: 50 },
  emptyText: { color: '#94A3B8', fontSize: 16, marginTop: 10 },
});