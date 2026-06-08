import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, Linking, Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// База данных памяток
const INFO_BLOCKS = [
  {
    id: 'iin',
    icon: 'card-outline',
    title: 'Получение ИИН для иностранцев',
    content: 'ИИН (Индивидуальный идентификационный номер) необходим для открытия банковских карт, покупки SIM-карты и получения госуслуг.\n\nГде получить: В любом ЦОНе (Центр обслуживания населения).\nДокументы: Загранпаспорт (с нотариально заверенным переводом, если он не на кириллице или латинице).\nСроки: Обычно выдается в течение 1-3 рабочих дней бесплатно.',
  },
  {
    id: 'migration',
    icon: 'airplane-outline',
    title: 'Миграционные правила',
    content: 'Уведомление о прибытии: Принимающая сторона (отель, хостел или владелец квартиры) обязана уведомить миграционную службу о вашем прибытии в течение 3 рабочих дней.\n\nСроки пребывания (без визы):\n• Граждане ЕАЭС (РФ, Беларусь, Армения, Кыргызстан) — до 90 дней.\n• Большинство стран СНГ — до 30 дней (с возможностью продления до 90).\nОбязательно проверяйте актуальные визовые требования для вашей страны.',
  },
  {
    id: 'pdd',
    icon: 'car-outline',
    title: 'ПДД и автомобилистам',
    content: '• Фары: Ближний свет или ДХО должны быть включены всегда, даже днем.\n• Скорость: В населенных пунктах — 60 км/ч (если не указано иное), на трассах — 100-110 км/ч, на автомагистралях — до 140 км/ч.\n• Документы: Водительское удостоверение, техпаспорт, страховка (ОГПО).\n• Доверенность: Если вы не владелец авто, страховка должна быть оформлена на вас (доверенность сейчас не обязательна, если вы вписаны в полис).',
  },
];

const EMERGENCY_NUMBERS = [
  { name: 'Единая служба спасения', number: '112', color: '#EF4444' },
  { name: 'Полиция', number: '102', color: '#3B82F6' },
  { name: 'Скорая помощь', number: '103', color: '#10B981' },
];

export default function GovScreen() {
  const router = useRouter();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const callNumber = (phone: string) => {
    Linking.openURL(`tel:${phone}`);
  };

  return (
    <View style={styles.mainWrapper}>
      {/* ФОНОВАЯ КАРТИНКА */}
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
          <Text style={styles.headerTitle}>Госуслуги и Право</Text>
          <View style={{ width: 40 }} /> 
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          {/* Кнопка регистрации иностранца (Заглушка) */}
          <TouchableOpacity 
            style={styles.registrationBtn} 
            activeOpacity={0.8} 
            onPress={() => console.log('Функция регистрации иностранца в разработке')}
          >
            <Ionicons name="document-text" size={24} color="#0D2B2B" />
            <Text style={styles.registrationBtnText}>Регистрация гостя</Text>
          </TouchableOpacity>

          {/* Блок экстренных телефонов */}
          <Text style={styles.sectionTitle}>Экстренные службы</Text>
          <View style={styles.emergencyContainer}>
            {EMERGENCY_NUMBERS.map((item, index) => (
              <TouchableOpacity 
                key={index} 
                style={styles.emergencyCard}
                onPress={() => callNumber(item.number)}
              >
                <View style={[styles.phoneIconBox, { backgroundColor: `${item.color}20` }]}>
                  <Ionicons name="call" size={24} color={item.color} />
                </View>
                <View style={styles.emergencyTextContainer}>
                  <Text style={styles.emergencyName}>{item.name}</Text>
                  <Text style={[styles.emergencyNumber, { color: item.color }]}>{item.number}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Блок памяток */}
          <Text style={styles.sectionTitle}>Памятка туристу</Text>
          {INFO_BLOCKS.map((item) => {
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
                  <Ionicons 
                    name={isExpanded ? "chevron-up" : "chevron-down"} 
                    size={24} 
                    color="#C9A84C" 
                  />
                </TouchableOpacity>
                
                {isExpanded && (
                  <View style={styles.accordionContent}>
                    <Text style={styles.accordionText}>{item.content}</Text>
                  </View>
                )}
              </View>
            );
          })}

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

  accordionContainer: { backgroundColor: 'rgba(26, 63, 63, 0.7)', borderRadius: 16, marginBottom: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.2)' },
  accordionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  accordionTitleRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  accordionIcon: { marginRight: 12 },
  accordionTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', flex: 1, paddingRight: 10 },
  accordionContent: { padding: 16, paddingTop: 0, borderTopWidth: 1, borderTopColor: 'rgba(201, 168, 76, 0.2)', marginTop: 8 },
  accordionText: { color: '#E2E8F0', fontSize: 15, lineHeight: 24 },
});