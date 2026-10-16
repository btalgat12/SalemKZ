import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ActivityIndicator, Image, Keyboard, Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { translate } from '../../constants/i18n';
import { useLanguageStore } from '../../store/languageStore';

export default function TranslatorScreen() {
  const language = useLanguageStore((state) => state.language);
  const t = (key: Parameters<typeof translate>[0], params?: Record<string, string | number>) => translate(key, language, params);
  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Функция для имитации/вызова онлайн-перевода
  const handleTranslate = () => {
    if (!inputText.trim()) return;
    
    Keyboard.dismiss();
    setIsLoading(true);

    // Имитация задержки ответа от сервера (онлайн-запрос)
    // Когда подключишь реальное API (Yandex/Google), сюда просто вставишь fetch-запрос
    setTimeout(() => {
      setIsLoading(false);
      if (inputText.toLowerCase().trim() === 'привет') {
        setTranslatedText('Сәлем');
      } else if (inputText.toLowerCase().trim() === 'как дела') {
        setTranslatedText('Қалайсың');
      } else {
        setTranslatedText(t('translatedOnline', { text: inputText }));
      }
    }, 800);
  };

  const clearTranslator = () => {
    setInputText('');
    setTranslatedText('');
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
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
            <Text style={styles.headerTitle}>{t('onlineTranslator')}</Text>
            <Text style={styles.headerSubtitle}>{t('translatorDirection')}</Text>
          </View>

          <View style={styles.content}>
            
            {/* Поле ввода (Русский) */}
            <View style={styles.inputBlock}>
              <View style={styles.langLabelRow}>
                <Text style={styles.langLabel}>{t('russian')}</Text>
                {inputText.length > 0 && (
                  <TouchableOpacity onPress={clearTranslator}>
                    <Ionicons name="close-circle" size={20} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>
              <TextInput
                style={styles.textInputStyle}
                placeholder={t('enterText')}
                placeholderTextColor="#94A3B8"
                multiline
                textAlignVertical="top"
                value={inputText}
                onChangeText={setInputText}
              />
            </View>

            {/* Кнопка действия (Перевести) */}
            <TouchableOpacity 
              style={[styles.translateBtn, !inputText.trim() && styles.translateBtnDisabled]} 
              activeOpacity={0.8}
              onPress={handleTranslate}
              disabled={!inputText.trim() || isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#0D2B2B" />
              ) : (
                <>
                  <Text style={styles.translateBtnText}>{t('translate')}</Text>
                  <Ionicons name="swap-horizontal" size={20} color="#0D2B2B" />
                </>
              )}
            </TouchableOpacity>

            {/* Поле вывода (Казахский) */}
            <View style={styles.outputBlock}>
              <Text style={styles.langLabelGold}>{t('kazakh')}</Text>
              <ScrollView style={styles.outputScroll} showsVerticalScrollIndicator={false}>
                <Text style={[styles.outputText, !translatedText && styles.outputPlaceholder]}>
                  {translatedText ? translatedText : t('translationPlaceholder')}
                </Text>
              </ScrollView>
            </View>

          </View>
        </SafeAreaView>
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  mainWrapper: { flex: 1, backgroundColor: '#0D2B2B' },
  absoluteBg: { position: 'absolute', width: '100%', height: '100%' },
  absoluteOverlay: { position: 'absolute', width: '100%', height: '100%', backgroundColor: 'rgba(13, 43, 43, 0.85)' },
  
  container: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  
  header: { paddingHorizontal: 24, paddingTop: 20, marginBottom: 20 },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 14, color: '#C9A84C', fontWeight: '600', marginTop: 4, letterSpacing: 1 },
  
  content: { flex: 1, paddingHorizontal: 24, justifyContent: 'flex-start', gap: 16 },
  
  // Блок ввода
  inputBlock: { backgroundColor: 'rgba(26, 63, 63, 0.8)', borderRadius: 20, padding: 16, height: 160, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  langLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  langLabel: { color: '#94A3B8', fontSize: 12, fontWeight: 'bold', letterSpacing: 1 },
  textInputStyle: { flex: 1, color: '#FFFFFF', fontSize: 18, padding: 0 },
  
  // Кнопка
  translateBtn: { backgroundColor: '#C9A84C', height: 55, borderRadius: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, shadowColor: '#C9A84C', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 4 },
  translateBtnDisabled: { backgroundColor: '#1A3F3F', opacity: 0.5 },
  translateBtnText: { color: '#0D2B2B', fontSize: 16, fontWeight: 'bold' },
  
  // Блок вывода
  outputBlock: { backgroundColor: 'rgba(26, 63, 63, 0.8)', borderRadius: 20, padding: 16, flex: 0.7, borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.2)' },
  langLabelGold: { color: '#C9A84C', fontSize: 12, fontWeight: 'bold', letterSpacing: 1, marginBottom: 8 },
  outputScroll: { flex: 1 },
  outputText: { color: '#FFFFFF', fontSize: 18, lineHeight: 26, fontWeight: '500' },
  outputPlaceholder: { color: '#64748B', fontStyle: 'italic' }
});
