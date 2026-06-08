import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  Dimensions, Image, Platform, SafeAreaView,
  ScrollView, StatusBar, StyleSheet, Text,
  TouchableOpacity, View
} from 'react-native';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    title: 'Откройте Мангистау',
    description: 'Уникальные маршруты, святые места и марсианские пейзажи региона в вашем кармане.',
    icon: 'compass-outline',
  },
  {
    id: '2',
    title: 'Безопасность в степи',
    description: 'Экстренная кнопка SOS, точные GPS-координаты и чек-листы для подготовки авто к бездорожью.',
    icon: 'shield-checkmark-outline',
  },
  {
    id: '3',
    title: 'Бронирование в 1 клик',
    description: 'Находите юрточные лагеря, бронируйте джип-туры и столики в ресторанах напрямую.',
    icon: 'storefront-outline',
  },
];

export default function OnboardingScreen() {
  const router       = useRouter();
  const scrollRef    = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleScroll = (event: any) => {
    const x = event.nativeEvent.contentOffset.x;
    const index = Math.round(x / width);
    if (index !== currentIndex && index >= 0 && index < SLIDES.length) {
      setCurrentIndex(index);
    }
  };

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      scrollRef.current?.scrollTo({ x: (currentIndex + 1) * width, animated: true });
    } else {
      completeOnboarding();
    }
  };

  const completeOnboarding = async () => {
    try {
      await AsyncStorage.setItem('@has_seen_onboarding', 'true');
    } catch (e) {
      console.error('AsyncStorage error:', e);
    } finally {
      // Всегда уходим на главную — даже если AsyncStorage упал
      router.replace('/(tabs)' as any);
    }
  };

  return (
    <View style={s.wrapper}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <Image
        source={require('../../assets/images/start-bg.png')}
        style={s.bg}
        resizeMode="cover"
      />
      {/* Градиент сверху — чтобы логотип читался */}
      <View style={s.gradientTop} />
      {/* Основной оверлей */}
      <View style={s.overlay} />

      <SafeAreaView style={s.container}>

        {/* Шапка — кнопка Пропустить */}
        <View style={s.header}>
          {currentIndex < SLIDES.length - 1 ? (
            <TouchableOpacity onPress={completeOnboarding} activeOpacity={0.7}>
              <Text style={s.skipText}>Пропустить</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ height: 20 }} />
          )}
        </View>

        {/* Слайдер */}
        <View style={s.sliderWrap}>
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
          >
            {SLIDES.map((slide) => (
              <View key={slide.id} style={s.slide}>
                <View style={s.iconWrap}>
                  <Ionicons name={slide.icon as any} size={90} color="#C9A84C" />
                </View>
                <Text style={s.title}>{slide.title}</Text>
                <Text style={s.desc}>{slide.description}</Text>
              </View>
            ))}
          </ScrollView>
        </View>

        {/* Футер — индикаторы + кнопка */}
        <View style={s.footer}>
          <View style={s.dots}>
            {SLIDES.map((_, i) => (
              <View
                key={i}
                style={[s.dot, currentIndex === i && s.dotActive]}
              />
            ))}
          </View>

          <TouchableOpacity style={s.btn} onPress={handleNext} activeOpacity={0.8}>
            <Text style={s.btnText}>
              {currentIndex === SLIDES.length - 1 ? 'Начать путешествие' : 'Далее'}
            </Text>
            <Ionicons
              name={currentIndex === SLIDES.length - 1
                ? 'checkmark-circle-outline'
                : 'arrow-forward'}
              size={20}
              color="#0D2B2B"
            />
          </TouchableOpacity>
        </View>

      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  wrapper:     { flex: 1, backgroundColor: '#0D2B2B' },
  bg:          { position: 'absolute', width: '100%', height: '100%' },
  gradientTop: {
    position: 'absolute', width: '100%', height: 200,
    // Имитация градиента сверху — тёмный к прозрачному
    backgroundColor: 'rgba(13, 43, 43, 0.7)',
  },
  overlay:     {
    position: 'absolute', width: '100%', height: '100%',
    backgroundColor: 'rgba(13, 43, 43, 0.55)',
  },
  container:   {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  header:      {
    alignItems: 'flex-end', paddingHorizontal: 20,
    paddingVertical: 15, height: 60, justifyContent: 'center',
  },
  skipText:    { color: '#C9A84C', fontSize: 16, fontWeight: '600' },

  sliderWrap:  { flex: 1 },
  slide:       {
    width, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 40,
  },
  iconWrap:    {
    width: 180, height: 180, borderRadius: 90,
    backgroundColor: 'rgba(26, 63, 63, 0.85)',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 40,
    borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.4)',
  },
  title:       {
    color: '#FFFFFF', fontSize: 28, fontWeight: 'bold',
    marginBottom: 16, textAlign: 'center',
  },
  desc:        { color: '#E2E8F0', fontSize: 16, textAlign: 'center', lineHeight: 24 },

  footer:      {
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    paddingTop: 10,
  },
  dots:        { flexDirection: 'row', justifyContent: 'center', marginBottom: 30, gap: 8 },
  dot:         { width: 10, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.3)' },
  dotActive:   { width: 30, backgroundColor: '#C9A84C' },

  btn:         {
    flexDirection: 'row', backgroundColor: '#C9A84C',
    height: 60, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center', gap: 10,
  },
  btnText:     { color: '#0D2B2B', fontSize: 18, fontWeight: 'bold' },
});