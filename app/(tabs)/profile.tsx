import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useCallback, useState } from 'react';
import { Alert, Modal, Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function ProfileScreen() {
  const router = useRouter(); 

  // Модалки и базовые настройки
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [passModalVisible, setPassModalVisible] = useState(false);
  const [currentLang, setCurrentLang] = useState('Русский');
  const [newPassword, setNewPassword] = useState('');

  // Имя пользователя
  const [userName, setUserName] = useState('Qonaq');

  // Раскрывающаяся платежная карта
  const [cardsExpanded, setCardsExpanded] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  // Чтение имени при загрузке вкладки
  useFocusEffect(
    useCallback(() => {
      const fetchName = async () => {
        try {
          const storedName = await AsyncStorage.getItem('@user_first_name');
          if (storedName) {
            setUserName(storedName);
          } else {
            setUserName('Qonaq');
          }
        } catch (error) {
          console.error("Ошибка при получении имени:", error);
        }
      };
      fetchName();
    }, [])
  );

  const handleDocumentPick = (docName: string) => {
    Alert.alert(
      docName,
      'Выберите действие для сканирования:',
      [
        { text: 'Отмена', style: 'cancel' },
        { text: 'Сделать фото (Камера)', onPress: () => processDocument(docName, 'camera') },
        { text: 'Выбрать из документов', onPress: () => processDocument(docName, 'library') },
      ]
    );
  };

  const processDocument = async (docName: string, source: 'camera' | 'library') => {
    try {
      let result;

      if (source === 'camera') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Ошибка', 'Нужен доступ к камере');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.8,
        });
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Ошибка', 'Нужен доступ к галерее/документам');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.8,
        });
      }

      if (!result.canceled && result.assets[0].uri) {
        const imageUri = result.assets[0].uri;

        const htmlContent = `
          <html>
            <body style="margin:0; padding:0; display:flex; justify-content:center; align-items:center; background-color:#ffffff;">
              <img src="${imageUri}" style="width:100%; height:auto; max-width:100%;" />
            </body>
          </html>
        `;

        const { uri } = await Print.printToFileAsync({ html: htmlContent });

        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: docName });
        } else {
          Alert.alert('Успешно', `Файл сохранен локально: ${uri}`);
        }
      }
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось обработать документ и перевести в PDF');
    }
  };

  const handleSavePassword = () => {
    if (newPassword.length < 6) {
      Alert.alert('Ошибка', 'Пароль должен быть не менее 6 символов');
      return;
    }
    Alert.alert('Успешно', 'Пароль успешно изменен!');
    setNewPassword('');
    setPassModalVisible(false);
  };

  const formatCardNumber = (text: string) => {
    const cleaned = text.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = cleaned.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length > 0) {
      setCardNumber(parts.join(' '));
    } else {
      setCardNumber(cleaned);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Выход из аккаунта',
      'Вы уверены, что хотите выйти?',
      [
        { text: 'Отмена', style: 'cancel' },
        { 
          text: 'Выйти', 
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.removeItem('@user_first_name');
            router.replace('/screens/auth'); 
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.header}>
          <View style={styles.avatarContainer}>
            <Ionicons name="person" size={40} color="#C9A84C" />
          </View>
          <Text style={styles.name}>{userName}</Text>
          <Text style={styles.subtitle}>Гость Мангистау</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Мои документы (В формат PDF)</Text>
          
          <TouchableOpacity style={styles.menuItem} activeOpacity={0.8} onPress={() => handleDocumentPick('Скан паспорта')}>
            <View style={styles.menuIcon}><Ionicons name="id-card" size={20} color="#C9A84C" /></View>
            <Text style={styles.menuText}>Скан паспорта</Text>
            <Ionicons name="scan" size={20} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} activeOpacity={0.8} onPress={() => handleDocumentPick('Водительское удостоверение')}>
            <View style={styles.menuIcon}><Ionicons name="car" size={20} color="#C9A84C" /></View>
            <Text style={styles.menuText}>Водительское удостоверение</Text>
            <Ionicons name="scan" size={20} color="#94A3B8" />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Финансы</Text>
          
          <TouchableOpacity 
            style={[styles.menuItem, cardsExpanded && styles.menuItemActive]} 
            activeOpacity={0.8} 
            onPress={() => setCardsExpanded(!cardsExpanded)}
          >
            <View style={styles.menuIcon}><Ionicons name="card" size={20} color="#C9A84C" /></View>
            <Text style={styles.menuText}>Платежные карты</Text>
            <Ionicons name={cardsExpanded ? "chevron-up" : "chevron-down"} size={20} color="#94A3B8" />
          </TouchableOpacity>

          {cardsExpanded && (
            <View style={styles.cardFormContainer}>
              <Text style={styles.formLabel}>Номер карты</Text>
              <TextInput
                style={styles.cardInput}
                placeholder="0000 0000 0000 0000"
                placeholderTextColor="#64748B"
                keyboardType="numeric"
                maxLength={19}
                value={cardNumber}
                onChangeText={formatCardNumber}
              />
              
              <View style={styles.rowInputs}>
                <View style={{ flex: 1, marginRight: 10 }}>
                  <Text style={styles.formLabel}>Срок действия</Text>
                  <TextInput
                    style={styles.cardInput}
                    placeholder="MM/YY"
                    placeholderTextColor="#64748B"
                    keyboardType="numeric"
                    maxLength={5}
                    value={cardExpiry}
                    onChangeText={setCardExpiry}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>CVV</Text>
                  <TextInput
                    style={styles.cardInput}
                    placeholder="000"
                    placeholderTextColor="#64748B"
                    keyboardType="numeric"
                    maxLength={3}
                    secureTextEntry
                    value={cardCvv}
                    onChangeText={setCardCvv}
                  />
                </View>
              </View>

              <TouchableOpacity style={styles.saveCardBtn} onPress={() => Alert.alert('Успешно', 'Карта успешно привязана!')}>
                <Text style={styles.saveCardBtnText}>Добавить карту</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Настройки</Text>
          
          {/* Кнопка Онбординга */}
          <TouchableOpacity 
            style={styles.menuItem} 
            activeOpacity={0.8} 
            onPress={() => router.push('/screens/onboarding' as any)}
          >
            <View style={styles.menuIcon}><Ionicons name="help-circle" size={20} color="#C9A84C" /></View>
            <Text style={styles.menuText}>Инструкция (Онбординг)</Text>
            <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} activeOpacity={0.8} onPress={() => setLangModalVisible(true)}>
            <View style={styles.menuIcon}><Ionicons name="language" size={20} color="#C9A84C" /></View>
            <Text style={styles.menuText}>Выбор языка</Text>
            <Text style={styles.menuValue}>{currentLang}</Text>
            <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} activeOpacity={0.8} onPress={() => setPassModalVisible(true)}>
            <View style={styles.menuIcon}><Ionicons name="lock-closed" size={20} color="#C9A84C" /></View>
            <Text style={styles.menuText}>Изменить пароль</Text>
            <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.logoutButton} activeOpacity={0.8} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="#EF4444" />
          <Text style={styles.logoutText}>Выйти из аккаунта</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* Модалки */}
      <Modal visible={langModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Выберите язык</Text>
            <TouchableOpacity style={styles.modalBtn} onPress={() => { setCurrentLang('Русский'); setLangModalVisible(false); }}>
              <Text style={styles.modalBtnText}>🇷🇺 Русский</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalBtn} onPress={() => { setCurrentLang('English'); setLangModalVisible(false); }}>
              <Text style={styles.modalBtnText}>🇬🇧 English</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setLangModalVisible(false)}>
              <Text style={styles.modalCancelText}>Отмена</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={passModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Новый пароль для входа</Text>
            <TextInput
              style={styles.input}
              placeholder="Введите новый пароль"
              placeholderTextColor="#94A3B8"
              secureTextEntry
              value={newPassword}
              onChangeText={setNewPassword}
            />
            <TouchableOpacity style={styles.saveBtn} onPress={handleSavePassword}>
              <Text style={styles.saveBtnText}>Сохранить новый пароль</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => { setPassModalVisible(false); setNewPassword(''); }}>
              <Text style={styles.modalCancelText}>Отмена</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D2B2B', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  scrollContent: { paddingBottom: 40 },
  header: { alignItems: 'center', paddingVertical: 30, borderBottomWidth: 1, borderBottomColor: 'rgba(255, 255, 255, 0.05)' },
  avatarContainer: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#1A3F3F', justifyContent: 'center', alignItems: 'center', marginBottom: 16, borderWidth: 2, borderColor: '#C9A84C' },
  name: { fontSize: 24, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#94A3B8' },
  section: { paddingHorizontal: 20, paddingTop: 25 },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 15 },
  
  menuItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A3F3F', padding: 16, borderRadius: 16, marginBottom: 10 },
  menuItemActive: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, marginBottom: 0 },
  menuIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#C9A84C20', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  menuText: { flex: 1, fontSize: 16, color: '#FFFFFF', fontWeight: '500' },
  menuValue: { fontSize: 14, color: '#C9A84C', marginRight: 10 },

  cardFormContainer: { backgroundColor: '#1A3F3F', padding: 20, borderBottomLeftRadius: 16, borderBottomRightRadius: 16, borderTopWidth: 1, borderTopColor: 'rgba(255, 255, 255, 0.05)', marginBottom: 10 },
  formLabel: { color: '#94A3B8', fontSize: 13, marginBottom: 8, fontWeight: '600' },
  cardInput: { backgroundColor: '#0D2B2B', color: '#FFFFFF', padding: 14, borderRadius: 12, fontSize: 16, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.15)' },
  rowInputs: { flexDirection: 'row', justifyContent: 'space-between' },
  saveCardBtn: { backgroundColor: '#C9A84C', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  saveCardBtnText: { color: '#0D2B2B', fontSize: 16, fontWeight: 'bold' },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(13, 43, 43, 0.85)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#1A3F3F', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.2)' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 20, textAlign: 'center' },
  modalBtn: { backgroundColor: 'rgba(255, 255, 255, 0.05)', padding: 16, borderRadius: 16, marginBottom: 12, alignItems: 'center' },
  modalBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  modalCancelBtn: { padding: 16, alignItems: 'center' },
  modalCancelText: { color: '#94A3B8', fontSize: 16 },
  input: { backgroundColor: '#0D2B2B', color: '#FFFFFF', padding: 16, borderRadius: 16, fontSize: 16, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  saveBtn: { backgroundColor: '#C9A84C', padding: 16, borderRadius: 16, alignItems: 'center' },
  saveBtnText: { color: '#0D2B2B', fontSize: 16, fontWeight: 'bold' },

  logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 35, paddingHorizontal: 20 },
  logoutText: { color: '#EF4444', fontSize: 16, fontWeight: 'bold', marginLeft: 8 },
});