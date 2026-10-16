import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { translate } from '../../constants/i18n';
import { useLanguageStore } from '../../store/languageStore';

// Тип для карточки
interface PaymentCard {
  id: string;
  last4: string;
  brand: 'visa' | 'mastercard' | 'unknown';
}

export default function CardsScreen() {
  const router = useRouter();
  const language = useLanguageStore((state) => state.language);
  const t = (key: Parameters<typeof translate>[0]) => translate(key, language);
  const [cards, setCards] = useState<PaymentCard[]>([]);
  const [isModalVisible, setModalVisible] = useState(false);

  // Состояния для формы новой карты
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  // Загружаем сохраненные карты при открытии экрана
  useEffect(() => {
    loadCards();
  }, []);

  const loadCards = async () => {
    try {
      const savedCards = await AsyncStorage.getItem('@my_payment_cards');
      if (savedCards) {
        setCards(JSON.parse(savedCards));
      }
    } catch {
      console.log('Ошибка загрузки карт');
    }
  };

  // Красивое форматирование номера карты (пробел каждые 4 цифры)
  const handleCardNumberChange = (text: string) => {
    const cleaned = text.replace(/\D/g, '');
    const match = cleaned.match(/.{1,4}/g);
    setCardNumber(match ? match.join(' ') : cleaned);
  };

  // Красивое форматирование даты (MM/YY)
  const handleExpiryChange = (text: string) => {
    const cleaned = text.replace(/\D/g, '');
    if (cleaned.length >= 3) {
      setExpiry(`${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}`);
    } else {
      setExpiry(cleaned);
    }
  };

  // Безопасное сохранение (только последние 4 цифры)
  const handleSaveCard = async () => {
    const cleanNumber = cardNumber.replace(/\s/g, '');
    if (cleanNumber.length !== 16) {
      Alert.alert(t('error'), 'Номер карты должен состоять из 16 цифр.');
      return;
    }
    if (expiry.length !== 5 || cvv.length !== 3) {
      Alert.alert(t('error'), 'Проверьте срок действия и CVV.');
      return;
    }

    // Определяем Visa (начинается с 4) или Mastercard (начинается с 5)
    const brand = cleanNumber.startsWith('4') ? 'visa' : cleanNumber.startsWith('5') ? 'mastercard' : 'unknown';
    const last4 = cleanNumber.slice(-4);

    const newCard: PaymentCard = {
      id: Date.now().toString(),
      last4,
      brand,
    };

    const updatedCards = [...cards, newCard];
    setCards(updatedCards);
    
    // Сохраняем в память телефона
    await AsyncStorage.setItem('@my_payment_cards', JSON.stringify(updatedCards));
    
    // Очищаем форму и закрываем модалку
    setCardNumber('');
    setExpiry('');
    setCvv('');
    setModalVisible(false);
  };

  // Удаление карты
  const handleDeleteCard = (id: string) => {
    Alert.alert(t('paymentCards'), 'Вы уверены, что хотите удалить эту карту?', [
      { text: t('cancel'), style: 'cancel' },
      { 
        text: 'Удалить', 
        style: 'destructive',
        onPress: async () => {
          const updatedCards = cards.filter(c => c.id !== id);
          setCards(updatedCards);
          await AsyncStorage.setItem('@my_payment_cards', JSON.stringify(updatedCards));
        }
      }
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Шапка экрана */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('myCards')}</Text>
        <View style={{ width: 40 }} /> 
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {cards.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="card-outline" size={60} color="#334155" />
            <Text style={styles.emptyText}>{t('noCards')}</Text>
          </View>
        ) : (
          cards.map((card) => (
            <View key={card.id} style={styles.cardItem}>
              <View style={styles.cardHeader}>
                <Ionicons 
                  name={card.brand === 'visa' ? 'logo-venmo' : 'card'} 
                  size={32} 
                  color="#FFFFFF" 
                />
                <TouchableOpacity onPress={() => handleDeleteCard(card.id)}>
                  <Ionicons name="trash-outline" size={24} color="#EF4444" />
                </TouchableOpacity>
              </View>
              <Text style={styles.cardNumber}>•••• •••• •••• {card.last4}</Text>
              <View style={styles.cardFooter}>
                <Text style={styles.cardLabel}>{t('statusActive')}</Text>
              </View>
            </View>
          ))
        )}

        <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
          <Ionicons name="add-circle-outline" size={24} color="#FFFFFF" />
          <Text style={styles.addBtnText}>{t('addNewCard')}</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* МОДАЛЬНОЕ ОКНО ДОБАВЛЕНИЯ КАРТЫ */}
      <Modal animationType="slide" transparent={true} visible={isModalVisible} onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('newCard')}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={28} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <View style={styles.inputBox}>
              <Text style={styles.inputLabel}>{t('cardNumber')}</Text>
              <TextInput
                style={styles.input}
                placeholder="0000 0000 0000 0000"
                placeholderTextColor="#64748B"
                keyboardType="numeric"
                maxLength={19} // 16 цифр + 3 пробела
                value={cardNumber}
                onChangeText={handleCardNumberChange}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.inputBox, { flex: 1, marginRight: 10 }]}>
                <Text style={styles.inputLabel}>{t('expiry')}</Text>
                <TextInput
                  style={styles.input}
                  placeholder={t('expiryPlaceholder')}
                  placeholderTextColor="#64748B"
                  keyboardType="numeric"
                  maxLength={5}
                  value={expiry}
                  onChangeText={handleExpiryChange}
                />
              </View>
              <View style={[styles.inputBox, { flex: 1 }]}>
                <Text style={styles.inputLabel}>CVV</Text>
                <TextInput
                  style={styles.input}
                  placeholder="***"
                  placeholderTextColor="#64748B"
                  keyboardType="numeric"
                  maxLength={3}
                  secureTextEntry
                  value={cvv}
                  onChangeText={setCvv}
                />
              </View>
            </View>

            <View style={styles.securityNote}>
              <Ionicons name="lock-closed" size={16} color="#10B981" />
              <Text style={styles.securityText}>{t('securityEncrypted')}</Text>
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSaveCard}>
              <Text style={styles.saveBtnText}>{t('linkCard')}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15 },
  backBtn: { padding: 8, backgroundColor: '#1E293B', borderRadius: 12 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF' },
  scrollContent: { padding: 20 },
  
  emptyState: { alignItems: 'center', marginTop: 60, marginBottom: 40 },
  emptyText: { color: '#64748B', fontSize: 16, marginTop: 16 },
  
  cardItem: { backgroundColor: '#1E293B', borderRadius: 20, padding: 24, marginBottom: 20, borderWidth: 1, borderColor: '#334155', elevation: 5 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 },
  cardNumber: { color: '#FFFFFF', fontSize: 22, letterSpacing: 2, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', marginBottom: 20 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  cardLabel: { color: '#10B981', fontSize: 14, fontWeight: 'bold' },

  addBtn: { flexDirection: 'row', backgroundColor: '#3B82F6', paddingVertical: 16, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  addBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', marginLeft: 8 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: '#1E293B', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 24, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#FFFFFF' },
  
  row: { flexDirection: 'row' },
  inputBox: { marginBottom: 16 },
  inputLabel: { color: '#94A3B8', fontSize: 14, marginBottom: 8 },
  input: { backgroundColor: '#0F172A', color: '#FFFFFF', fontSize: 18, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#334155' },
  
  securityNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10, marginBottom: 24 },
  securityText: { color: '#10B981', marginLeft: 8, fontSize: 14 },
  
  saveBtn: { backgroundColor: '#3B82F6', paddingVertical: 18, borderRadius: 16, alignItems: 'center' },
  saveBtnText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
});
