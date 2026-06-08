import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView, Modal, Platform, SafeAreaView,
  ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native';

// Импортируем Firebase
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../../firebaseConfig';

// --- СПРАВОЧНИКИ ---
import { COUNTRIES, REGIONS_KZ, VISIT_PURPOSES } from '../../constants/data';

export default function AuthScreen() {
  const router = useRouter();

  // --- СОСТОЯНИЯ ВХОДА ---
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // --- СОСТОЯНИЯ РЕГИСТРАЦИИ ---
  const [regModalVisible, setRegModalVisible] = useState(false);
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [daysInKz, setDaysInKz] = useState('');
  
  // Дата рождения
  const [birthDate, setBirthDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isDateSelected, setIsDateSelected] = useState(false);

  // Состояния для селекторов
  const [citizenship, setCitizenship] = useState('');
  const [arrivedFrom, setArrivedFrom] = useState('');
  const [visitPurpose, setVisitPurpose] = useState('');
  const [visitRegion, setVisitRegion] = useState('');

  // Состояние для управления кастомным Bottom Sheet
  const [selectorVisible, setSelectorVisible] = useState(false);
  const [selectorData, setSelectorData] = useState<string[]>([]);
  const [selectorTitle, setSelectorTitle] = useState('');
  const [currentSelectField, setCurrentSelectField] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // --- ФУНКЦИИ ЛОГИКИ ---

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Ошибка', 'Введите email и пароль');
      return;
    }

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      const userDocRef = doc(db, 'users', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        if (userData.firstName) {
          await AsyncStorage.setItem('@user_first_name', userData.firstName);
        }
      }

      router.replace('/screens/promo' as any);
    } catch (error: any) {
      Alert.alert('Ошибка входа', error.message);
    }
  };

  const handleForgotPassword = () => {
    if (!email) {
      Alert.alert('Ошибка', 'Пожалуйста, введите ваш email в поле логина.');
      return;
    }
    Alert.alert('Восстановление', `Новый пароль отправлен на почту:\n${email}`);
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || birthDate;
    setShowDatePicker(Platform.OS === 'ios');
    setBirthDate(currentDate);
    setIsDateSelected(true);
  };

  const formatDate = (date: Date) => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  };

  const openSelector = (field: string, title: string, data: string[]) => {
    Keyboard.dismiss();
    setCurrentSelectField(field);
    setSelectorTitle(title);
    setSelectorData(data);
    setSearchQuery('');
    setSelectorVisible(true);
  };

  const handleSelectOption = (item: string) => {
    switch (currentSelectField) {
      case 'citizenship': setCitizenship(item); break;
      case 'arrivedFrom': setArrivedFrom(item); break;
      case 'purpose': setVisitPurpose(item); break;
      case 'region': setVisitRegion(item); break;
    }
    setSelectorVisible(false);
  };

  const handleRegisterSubmit = async () => {
    if (!regEmail || !regPassword || !lastName || !firstName || !isDateSelected || !citizenship || !arrivedFrom || !visitPurpose || !visitRegion) {
      Alert.alert('Ошибка', 'Пожалуйста, заполните все поля анкеты');
      return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, regEmail, regPassword);
      const user = userCredential.user;

      await setDoc(doc(db, 'users', user.uid), {
        firstName,
        lastName,
        email: regEmail,
        birthDate: formatDate(birthDate),
        citizenship,
        arrivedFrom,
        visitPurpose,
        visitRegion,
        daysInKz: daysInKz ? Number(daysInKz) : 0,
        registrationDate: new Date().toISOString(),
      });

      await AsyncStorage.setItem('@user_first_name', firstName);

      Alert.alert('Успешно', 'Регистрация завершена!');
      setRegModalVisible(false);
      router.replace('/screens/promo' as any);
      
    } catch (error: any) {
      Alert.alert('Ошибка регистрации', error.message);
    }
  };

  const filteredSelectorData = selectorData.filter(item =>
    item.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={styles.mainWrapper}>
      <Image source={require('../../assets/images/start-bg.png')} style={styles.absoluteBg} resizeMode="cover" />
      <View style={styles.absoluteOverlay} />

      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
          
          <View style={styles.logoSection}>
            <Image 
              source={require('../../assets/images/icon1.png')} 
              style={styles.logoIcon} 
              resizeMode="contain"
            />
            <Text style={styles.logoTitle}>Salem KZ</Text>
            <Text style={styles.logoSubtitle}>WELCOME TO KAZAKHSTAN</Text>
          </View>

          <View style={styles.formContainer}>
            <Text style={styles.formTitle}>Вход в систему</Text>

            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={20} color="#C9A84C" style={styles.inputIcon} />
              <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#94A3B8" keyboardType="email-address" value={email} onChangeText={setEmail} autoCapitalize="none" />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color="#C9A84C" style={styles.inputIcon} />
              <TextInput style={styles.input} placeholder="Пароль" placeholderTextColor="#94A3B8" secureTextEntry={!showPassword} value={password} onChangeText={setPassword} />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? "eye-outline" : "eye-off-outline"} size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.forgotPassword} onPress={handleForgotPassword}>
              <Text style={styles.forgotText}>Забыли пароль?</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.loginBtn} activeOpacity={0.8} onPress={handleLogin}>
              <Text style={styles.loginBtnText}>Войти</Text>
              <Ionicons name="log-in-outline" size={24} color="#0D2B2B" />
            </TouchableOpacity>

            <View style={styles.registerWrapper}>
              <Text style={styles.footerText}>Нет аккаунта? </Text>
              <TouchableOpacity onPress={() => setRegModalVisible(true)}>
                <Text style={styles.registerText}>Зарегистрироваться</Text>
              </TouchableOpacity>
            </View>
          </View>

        </KeyboardAvoidingView>
      </SafeAreaView>

      <Modal visible={regModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Создание аккаунта</Text>
              <TouchableOpacity onPress={() => setRegModalVisible(false)} style={styles.closeIcon}>
                <Ionicons name="close" size={28} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
              <Text style={styles.label}>Email для входа</Text>
              <TextInput style={styles.modalInput} placeholder="mail@example.com" placeholderTextColor="#64748B" value={regEmail} onChangeText={setRegEmail} autoCapitalize="none" keyboardType="email-address" />

              <Text style={styles.label}>Придумайте пароль</Text>
              <TextInput style={styles.modalInput} placeholder="Минимум 6 символов" placeholderTextColor="#64748B" value={regPassword} onChangeText={setRegPassword} secureTextEntry />

              <Text style={styles.label}>Фамилия</Text>
              <TextInput style={styles.modalInput} placeholder="Например: Иванов" placeholderTextColor="#64748B" value={lastName} onChangeText={setLastName} />

              <Text style={styles.label}>Имя</Text>
              <TextInput style={styles.modalInput} placeholder="Например: Иван" placeholderTextColor="#64748B" value={firstName} onChangeText={setFirstName} />

              <Text style={styles.label}>Дата рождения</Text>
              <TouchableOpacity style={styles.modalSelector} onPress={() => setShowDatePicker(true)}>
                <Text style={[styles.selectorText, !isDateSelected && styles.placeholderText]}>
                  {isDateSelected ? formatDate(birthDate) : "Выберите дату"}
                </Text>
                <Ionicons name="calendar-outline" size={20} color="#94A3B8" />
              </TouchableOpacity>

              {showDatePicker && (
                <DateTimePicker
                  value={birthDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={handleDateChange}
                  maximumDate={new Date()}
                />
              )}

              <Text style={styles.label}>Гражданство</Text>
              <TouchableOpacity style={styles.modalSelector} onPress={() => openSelector('citizenship', 'Выберите гражданство', COUNTRIES)}>
                <Text style={[styles.selectorText, !citizenship && styles.placeholderText]}>{citizenship || "Выбрать..."}</Text>
                <Ionicons name="chevron-down" size={20} color="#94A3B8" />
              </TouchableOpacity>

              <Text style={styles.label}>Страна прибытия (откуда приехали)</Text>
              <TouchableOpacity style={styles.modalSelector} onPress={() => openSelector('arrivedFrom', 'Откуда вы приехали?', COUNTRIES)}>
                <Text style={[styles.selectorText, !arrivedFrom && styles.placeholderText]}>{arrivedFrom || "Выбрать..."}</Text>
                <Ionicons name="chevron-down" size={20} color="#94A3B8" />
              </TouchableOpacity>

              <Text style={styles.label}>Цель приезда</Text>
              <TouchableOpacity style={styles.modalSelector} onPress={() => openSelector('purpose', 'Цель приезда', VISIT_PURPOSES)}>
                <Text style={[styles.selectorText, !visitPurpose && styles.placeholderText]}>{visitPurpose || "Выбрать..."}</Text>
                <Ionicons name="chevron-down" size={20} color="#94A3B8" />
              </TouchableOpacity>

              <Text style={styles.label}>Область посещения</Text>
              <TouchableOpacity style={styles.modalSelector} onPress={() => openSelector('region', 'Выберите область', REGIONS_KZ)}>
                <Text style={[styles.selectorText, !visitRegion && styles.placeholderText]}>{visitRegion || "Выбрать..."}</Text>
                <Ionicons name="chevron-down" size={20} color="#94A3B8" />
              </TouchableOpacity>

              <Text style={styles.label}>На сколько дней приехали? (необязательно)</Text>
              <TextInput style={styles.modalInput} placeholder="Например: 14" placeholderTextColor="#64748B" keyboardType="numeric" maxLength={3} value={daysInKz} onChangeText={setDaysInKz} />

              <TouchableOpacity style={styles.submitRegBtn} activeOpacity={0.8} onPress={handleRegisterSubmit}>
                <Text style={styles.submitRegBtnText}>Завершить регистрацию</Text>
              </TouchableOpacity>
              
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={selectorVisible} animationType="fade" transparent>
        <TouchableOpacity style={styles.bottomSheetOverlay} activeOpacity={1} onPress={() => setSelectorVisible(false)}>
          <TouchableWithoutFeedback>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.bottomSheetContent}>
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>{selectorTitle}</Text>
              
              <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color="#94A3B8" />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Поиск..."
                  placeholderTextColor="#64748B"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>
              
              <FlatList
                data={filteredSelectorData}
                keyExtractor={(item) => item}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.sheetItem} onPress={() => handleSelectOption(item)}>
                    <Text style={styles.sheetItemText}>{item}</Text>
                    { (item === citizenship || item === arrivedFrom || item === visitPurpose || item === visitRegion) && (
                      <Ionicons name="checkmark" size={24} color="#C9A84C" />
                    )}
                  </TouchableOpacity>
                )}
                ListEmptyComponent={
                  <Text style={{color: '#94A3B8', textAlign: 'center', marginTop: 20}}>
                    Ничего не найдено
                  </Text>
                }
              />
            </KeyboardAvoidingView>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  mainWrapper: { flex: 1, backgroundColor: '#0D2B2B' },
  absoluteBg: { position: 'absolute', width: '100%', height: '100%' },
  absoluteOverlay: { position: 'absolute', width: '100%', height: '100%', backgroundColor: 'rgba(13, 43, 43, 0.6)' },
  container: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  
  keyboardView: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, paddingBottom: Platform.OS === 'ios' ? 20 : 10 },
  
  logoSection: { alignItems: 'center', marginBottom: 40 },
  logoIcon: { width: 100, height: 100, marginBottom: 8 },
  logoTitle: { fontSize: 48, fontWeight: '800', color: '#FFFFFF', letterSpacing: 1 },
  logoSubtitle: { fontSize: 14, fontWeight: '600', color: '#C9A84C', letterSpacing: 3, marginTop: 4 },
  
  formContainer: { backgroundColor: 'rgba(26, 63, 63, 0.85)', padding: 24, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.3)', width: '100%' },
  formTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 24, textAlign: 'center' },
  
  inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(13, 43, 43, 0.8)', borderRadius: 16, paddingHorizontal: 16, height: 60, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  inputIcon: { marginRight: 12 },
  input: { flex: 1, color: '#FFFFFF', fontSize: 16 },
  
  forgotPassword: { alignItems: 'flex-end', marginBottom: 24 },
  forgotText: { color: '#C9A84C', fontSize: 14, fontWeight: '500' },
  
  loginBtn: { flexDirection: 'row', backgroundColor: '#C9A84C', height: 60, borderRadius: 16, justifyContent: 'center', alignItems: 'center', gap: 10 },
  loginBtnText: { color: '#0D2B2B', fontSize: 18, fontWeight: 'bold' },
  
  registerWrapper: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  footerText: { color: '#E2E8F0', fontSize: 15 },
  registerText: { color: '#C9A84C', fontSize: 15, fontWeight: 'bold' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(13, 43, 43, 0.9)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#1A3F3F', borderTopLeftRadius: 24, borderTopRightRadius: 24, height: '90%', paddingHorizontal: 25, paddingTop: 20, borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.2)' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#FFFFFF' },
  closeIcon: { padding: 5 },
  
  scrollContent: { paddingBottom: 60 },
  label: { color: '#94A3B8', fontSize: 14, marginBottom: 8, fontWeight: '600', marginLeft: 5, marginTop: 10 },
  modalInput: { backgroundColor: '#0D2B2B', color: '#FFFFFF', padding: 16, borderRadius: 14, fontSize: 16, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.05)' },
  
  modalSelector: { backgroundColor: '#0D2B2B', padding: 16, borderRadius: 14, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.05)', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  selectorText: { color: '#FFFFFF', fontSize: 16 },
  placeholderText: { color: '#64748B' },

  submitRegBtn: { backgroundColor: '#C9A84C', padding: 18, borderRadius: 16, alignItems: 'center', marginTop: 20 },
  submitRegBtnText: { color: '#0D2B2B', fontSize: 18, fontWeight: 'bold' },

  bottomSheetOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end' },
  bottomSheetContent: { backgroundColor: '#1A3F3F', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '80%' },
  sheetHandle: { width: 40, height: 4, backgroundColor: '#94A3B8', borderRadius: 2, alignSelf: 'center', marginBottom: 20, opacity: 0.5 },
  sheetTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 20, textAlign: 'center' },
  sheetItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255, 255, 255, 0.1)' },
  sheetItemText: { color: '#FFFFFF', fontSize: 16 },

  searchContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#0D2B2B', 
    borderRadius: 12, 
    paddingHorizontal: 12, 
    marginBottom: 16, 
    borderWidth: 1, 
    borderColor: 'rgba(255, 255, 255, 0.05)' 
  },
  searchInput: { 
    flex: 1, 
    color: '#FFFFFF', 
    fontSize: 16, 
    paddingVertical: 12, 
    marginLeft: 8 
  },
});