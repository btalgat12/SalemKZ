import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, LayoutAnimation, Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, UIManager, View } from 'react-native';

// Включаем анимацию для Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const TIPS_DATA = [
  {
    id: 'auto',
    title: 'Подготовка авто к степи',
    icon: 'car-sport',
    items: [
      {
        subtitle: 'Аккумулятор и электрика',
        content: 'Степь не прощает севших батарей. Обязательно проверьте реальные пусковые токи аккумулятора — он должен выдавать стабильные 64-69 ампер. Если у вас гибрид, проинспектируйте запас хода установки на чистой тяге.'
      },
      {
        subtitle: 'Технические жидкости',
        content: 'Проверьте уровень антифриза, тормозной жидкости и масла. Возьмите с собой по 1 литру каждой жидкости на доливку.'
      },
      {
        subtitle: 'Колеса и давление',
        content: 'Для езды по песку давление нужно стравливать до 1.0-1.2 атмосфер. Обязательно возьмите надежный компрессор, полноразмерную запаску и ремкомплект для шин.'
      },
      {
        subtitle: 'Аптечка и выживание',
        content: 'Запас питьевой воды: минимум 5 литров на человека в сутки. Базовая аптечка: жгуты, антисептики, средства от желудочных инфекций, препараты от давления и аллергии.'
      }
    ]
  },
  {
    id: 'holy',
    title: 'Святые места (Әулиелер)',
    icon: 'moon',
    items: [
      {
        subtitle: 'Правила посещения',
        content: 'Святые места (Бекет-Ата, Шопан-Ата) требуют уважения. Запрещено громко разговаривать, курить и распивать алкоголь. Желательно оставить пожертвование (садақа).'
      },
      {
        subtitle: 'Дресс-код',
        content: 'Одежда должна быть скромной. Для мужчин: брюки ниже колен, плечи закрыты. Для женщин: длинная юбка или платье, закрытые плечи и обязательно платок на голову.'
      },
      {
        subtitle: 'Дәрет алу (Омовение)',
        content: 'Перед посещением подземных мечетей принято совершать ритуальное омовение (дәрет): мытье рук до запястий, полоскание рта и носа, умывание лица, мытье рук до локтей, протирание головы и ушей, мытье ног до щиколоток.'
      }
    ]
  },
  {
    id: 'food',
    title: 'Казахская кухня',
    icon: 'restaurant',
    items: [
      {
        subtitle: 'Бешбармак',
        content: 'Главное блюдо кочевников. Вареное мясо (конина или баранина) подается на тонко раскатанном тесте с луковым бульоном (тұздық).'
      },
      {
        subtitle: 'Қуырдақ',
        content: 'Сытное блюдо из жареных субпродуктов (печень, легкие, сердце, почки) с добавлением картофеля и лука.'
      },
      {
        subtitle: 'Шұбат',
        content: 'Традиционный кисломолочный напиток из верблюжьего молока. Отлично утоляет жажду в жару и обладает целебными свойствами. Мангистау славится лучшим шубатом!'
      }
    ]
  },
  {
    id: 'culture',
    title: 'Традиции и Этикет',
    icon: 'people',
    items: [
      {
        subtitle: 'Гостеприимство',
        content: 'Гость в степи — посланник Бога. Отказываться от предложенного угощения (особенно чая или хлеба) считается проявлением неуважения.'
      },
      {
        subtitle: 'Бата (Благословение)',
        content: 'В конце застолья или перед дальней дорогой самый старший за столом (ақсақал) дает бата — словесное благословение. В этот момент нужно раскрыть ладони, а по завершении провести ими по лицу.'
      }
    ]
  }
];

export default function TipsScreen() {
  const router = useRouter();
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  const toggleSection = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedSection(expandedSection === id ? null : id);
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
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Советы и Энциклопедия</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.pageDescription}>
            Изучите правила степи, подготовьте автомобиль и познакомьтесь с культурой Мангистау перед поездкой.
          </Text>

          {TIPS_DATA.map((section) => {
            const isExpanded = expandedSection === section.id;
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
                    <Text style={styles.sectionTitle}>{section.title}</Text>
                  </View>
                  <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={24} color="#C9A84C" />
                </TouchableOpacity>

                {isExpanded && (
                  <View style={styles.accordionContent}>
                    {section.items.map((item, index) => (
                      <View key={index} style={styles.contentBlock}>
                        <Text style={styles.contentSubtitle}>{item.subtitle}</Text>
                        <Text style={styles.contentText}>{item.content}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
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
  scrollContent: { padding: 20, paddingBottom: 40 },
  pageDescription: { color: '#94A3B8', fontSize: 16, lineHeight: 24, marginBottom: 24, textAlign: 'center' },
  sectionContainer: { backgroundColor: 'rgba(26, 63, 63, 0.8)', borderRadius: 16, marginBottom: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.2)' },
  accordionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  iconBox: { width: 44, height: 44, borderRadius: 12, backgroundColor: 'rgba(201, 168, 76, 0.15)', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF', flex: 1 },
  accordionContent: { paddingHorizontal: 16, paddingBottom: 16, borderTopWidth: 1, borderTopColor: 'rgba(201, 168, 76, 0.2)', paddingTop: 16 },
  contentBlock: { marginBottom: 16 },
  contentSubtitle: { fontSize: 16, fontWeight: 'bold', color: '#C9A84C', marginBottom: 6 },
  contentText: { fontSize: 15, color: '#E2E8F0', lineHeight: 22 },
});