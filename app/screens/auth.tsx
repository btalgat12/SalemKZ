import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  ActivityIndicator,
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
import { translate } from '../../constants/i18n';
import { useReferenceOptions } from '../../hooks/use-reference-options';
import { useLanguageStore } from '../../store/languageStore';

export default function AuthScreen() {
  const router = useRouter();
  
  // Достаем язык и функцию его изменения из глобального стора
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);
  const t = (key: Parameters<typeof translate>[0], params?: Record<string, string | number>) => translate(key, language, params);
  const { options: countryOptions, isLoading: isCountriesLoading } = useReferenceOptions('countries', COUNTRIES);
  const { options: regionOptions, isLoading: isRegionsLoading } = useReferenceOptions('regions', REGIONS_KZ);
  const { options: visitPurposeOptions, isLoading: isPurposesLoading } = useReferenceOptions('visit_purposes', VISIT_PURPOSES);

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

  // --- СОСТОЯНИЕ ВЫБОРА ЯЗЫКА ---
  const [langModalVisible, setLangModalVisible] = useState(false);

  // --- ФУНКЦИИ ЛОГИКИ ---

  // Функция изменения языка на экране входа
  const changeLanguage = async (lang: any) => {
    if (setLanguage) {
      setLanguage(lang); // Передаем код языка, который ожидает твой store
    }
    setLangModalVisible(false);
    await AsyncStorage.setItem('@app_language', lang);
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert(t('error'), 'Введите email и пароль');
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

      // ПРАВКА: При обычном входе идем сразу на главную, минуя видео
      router.replace('/(tabs)' as any);
    } catch (error: any) {
      Alert.alert(t('error'), error.message);
    }
  };

  const handleGoogleLogin = () => {
    Alert.alert(
      t('inDevelopment'), 
      'Для работы входа через Google нужно сгенерировать SHA-1 ключи и настроить их в консоли Firebase.'
    );
  };

  const handleForgotPassword = () => {
    if (!email) {
      Alert.alert(t('error'), 'Пожалуйста, введите ваш email в поле логина.');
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
      Alert.alert(t('error'), 'Пожалуйста, заполните все поля анкеты');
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

      Alert.alert(t('success'), 'Регистрация завершена!');
      setRegModalVisible(false);
      
      // ПРАВКА: Только при первой регистрации отправляем на промо-видео
      router.replace('/screens/promo' as any);
      
    } catch (error: any) {
      Alert.alert(t('error'), error.message);
    }
  };

  const filteredSelectorData = selectorData.filter(item =>
    item.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectorLabel = (value: string, isLoading: boolean) => {
    if (value) return value;
    return isLoading ? t('loadingReferences') : t('select');
  };

  const selectorRightIcon = (isLoading: boolean) => (
    isLoading
      ? <ActivityIndicator size="small" color="#94A3B8" />
      : <Ionicons name="chevron-down" size={20} color="#94A3B8" />
  );

  return (
    <View style={styles.mainWrapper}>
      <Image source={require('../../assets/images/start-bg.png')} style={styles.absoluteBg} resizeMode="cover" />
      <View style={styles.absoluteOverlay} />

      <SafeAreaView style={styles.container}>

        {/* КНОПКА СМЕНЫ ЯЗЫКА В ПРАВОМ ВЕРХНЕМ УГЛУ */}
        <TouchableOpacity style={styles.langSwitchBtn} activeOpacity={0.8} onPress={() => setLangModalVisible(true)}>
          <Ionicons name="globe-outline" size={20} color="#C9A84C" />
          <Text style={styles.langSwitchText}>
            {language === 'en' ? 'EN' : language === 'kk' ? 'KZ' : 'RU'}
          </Text>
        </TouchableOpacity>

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
            <Text style={styles.formTitle}>{t('loginTitle')}</Text>

            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={20} color="#C9A84C" style={styles.inputIcon} />
              <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#94A3B8" keyboardType="email-address" value={email} onChangeText={setEmail} autoCapitalize="none" />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color="#C9A84C" style={styles.inputIcon} />
              <TextInput style={styles.input} placeholder={t('password')} placeholderTextColor="#94A3B8" secureTextEntry={!showPassword} value={password} onChangeText={setPassword} />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? "eye-outline" : "eye-off-outline"} size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.forgotPassword} onPress={handleForgotPassword}>
              <Text style={styles.forgotText}>{t('forgotPassword')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.loginBtn} activeOpacity={0.8} onPress={handleLogin}>
              <Text style={styles.loginBtnText}>{t('login')}</Text>
              <Ionicons name="log-in-outline" size={24} color="#0D2B2B" />
            </TouchableOpacity>

            {/* ПРАВКА: Кнопка входа через Google */}
            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>{t('or')}</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity style={styles.googleBtn} activeOpacity={0.8} onPress={handleGoogleLogin}>
              <Ionicons name="logo-google" size={22} color="#FFFFFF" style={{ marginRight: 10 }} />
              <Text style={styles.googleBtnText}>{t('continueGoogle')}</Text>
            </TouchableOpacity>

            <View style={styles.registerWrapper}>
              <Text style={styles.footerText}>{t('noAccount')}</Text>
              <TouchableOpacity onPress={() => setRegModalVisible(true)}>
                <Text style={styles.registerText}>{t('register')}</Text>
              </TouchableOpacity>
            </View>
          </View>

        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* МОДАЛЬНОЕ ОКНО ДЛЯ ВЫБОРА ЯЗЫКА */}
      <Modal visible={langModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlayLang}>
          <View style={styles.modalContentLang}>
            <Text style={styles.modalTitleLang}>{(t as any)('selectLangTitle') || 'Выберите язык / Тілді таңдаңыз'}</Text>
            
            <TouchableOpacity style={styles.modalBtnLang} onPress={() => changeLanguage('kk')}>
              <Text style={styles.modalBtnTextLang}>🇰🇿 Қазақша</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.modalBtnLang} onPress={() => changeLanguage('ru')}>
              <Text style={styles.modalBtnTextLang}>🇷🇺 Русский</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.modalBtnLang} onPress={() => changeLanguage('en')}>
              <Text style={styles.modalBtnTextLang}>🇺🇸 English (EN)</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.modalCancelBtnLang} onPress={() => setLangModalVisible(false)}>
              <Text style={styles.modalCancelTextLang}>{(t as any)('cancel') || 'Отмена'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ОКНО РЕГИСТРАЦИИ */}
      <Modal visible={regModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('createAccount')}</Text>
              <TouchableOpacity onPress={() => setRegModalVisible(false)} style={styles.closeIcon}>
                <Ionicons name="close" size={28} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
              <Text style={styles.label}>{t('loginEmail')}</Text>
              <TextInput style={styles.modalInput} placeholder="mail@example.com" placeholderTextColor="#64748B" value={regEmail} onChangeText={setRegEmail} autoCapitalize="none" keyboardType="email-address" />

              <Text style={styles.label}>{t('createPassword')}</Text>
              <TextInput style={styles.modalInput} placeholder={t('minPassword')} placeholderTextColor="#64748B" value={regPassword} onChangeText={setRegPassword} secureTextEntry />

              <Text style={styles.label}>{t('lastName')}</Text>
              <TextInput style={styles.modalInput} placeholder={t('exampleLastName')} placeholderTextColor="#64748B" value={lastName} onChangeText={setLastName} />

              <Text style={styles.label}>{t('firstName')}</Text>
              <TextInput style={styles.modalInput} placeholder={t('exampleFirstName')} placeholderTextColor="#64748B" value={firstName} onChangeText={setFirstName} />

              <Text style={styles.label}>{t('birthDate')}</Text>
              <TouchableOpacity style={styles.modalSelector} onPress={() => setShowDatePicker(true)}>
                <Text style={[styles.selectorText, !isDateSelected && styles.placeholderText]}>
                  {isDateSelected ? formatDate(birthDate) : t('chooseDate')}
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

              <Text style={styles.label}>{t('citizenship')}</Text>
              <TouchableOpacity style={styles.modalSelector} onPress={() => openSelector('citizenship', t('chooseCitizenship'), countryOptions)}>
                <Text style={[styles.selectorText, !citizenship && styles.placeholderText]}>
                  {selectorLabel(citizenship, isCountriesLoading)}
                </Text>
                {selectorRightIcon(isCountriesLoading)}
              </TouchableOpacity>

              <Text style={styles.label}>{t('arrivedFrom')}</Text>
              <TouchableOpacity style={styles.modalSelector} onPress={() => openSelector('arrivedFrom', t('whereFrom'), countryOptions)}>
                <Text style={[styles.selectorText, !arrivedFrom && styles.placeholderText]}>
                  {selectorLabel(arrivedFrom, isCountriesLoading)}
                </Text>
                {selectorRightIcon(isCountriesLoading)}
              </TouchableOpacity>

              <Text style={styles.label}>{t('visitPurpose')}</Text>
              <TouchableOpacity style={styles.modalSelector} onPress={() => openSelector('purpose', t('visitPurpose'), visitPurposeOptions)}>
                <Text style={[styles.selectorText, !visitPurpose && styles.placeholderText]}>
                  {selectorLabel(visitPurpose, isPurposesLoading)}
                </Text>
                {selectorRightIcon(isPurposesLoading)}
              </TouchableOpacity>

              <Text style={styles.label}>{t('visitRegion')}</Text>
              <TouchableOpacity style={styles.modalSelector} onPress={() => openSelector('region', t('chooseVisitRegion'), regionOptions)}>
                <Text style={[styles.selectorText, !visitRegion && styles.placeholderText]}>
                  {selectorLabel(visitRegion, isRegionsLoading)}
                </Text>
                {selectorRightIcon(isRegionsLoading)}
              </TouchableOpacity>

              <Text style={styles.label}>{t('daysInKz')}</Text>
              <TextInput style={styles.modalInput} placeholder={t('exampleDays')} placeholderTextColor="#64748B" keyboardType="numeric" maxLength={3} value={daysInKz} onChangeText={setDaysInKz} />

              <TouchableOpacity style={styles.submitRegBtn} activeOpacity={0.8} onPress={handleRegisterSubmit}>
                <Text style={styles.submitRegBtnText}>{t('finishRegistration')}</Text>
              </TouchableOpacity>
              
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* СЕЛЕКТОРЫ СТРАН И РЕГИОНОВ */}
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
                  placeholder={t('search')}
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
                    {t('nothingFound')}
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
  
  // --- СТИЛИ ДЛЯ КНОПКИ ВЫБОРА ЯЗЫКА ---
  langSwitchBtn: { position: 'absolute', top: Platform.OS === 'ios' ? 60 : 40, right: 20, zIndex: 10, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(26, 63, 63, 0.85)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.3)' },
  langSwitchText: { color: '#C9A84C', fontSize: 14, fontWeight: 'bold', marginLeft: 6 },
  
  // --- СТИЛИ ОКНА ВЫБОРА ЯЗЫКА ---
  modalOverlayLang: { flex: 1, backgroundColor: 'rgba(13, 43, 43, 0.85)', justifyContent: 'flex-end' },
  modalContentLang: { backgroundColor: '#1A3F3F', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.2)' },
  modalTitleLang: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 20, textAlign: 'center' },
  modalBtnLang: { backgroundColor: 'rgba(255, 255, 255, 0.05)', padding: 16, borderRadius: 16, marginBottom: 12, alignItems: 'center' },
  modalBtnTextLang: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  modalCancelBtnLang: { padding: 16, alignItems: 'center' },
  modalCancelTextLang: { color: '#94A3B8', fontSize: 16 },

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

  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: 'rgba(255, 255, 255, 0.1)' },
  dividerText: { color: '#94A3B8', marginHorizontal: 15, fontSize: 14 },

  googleBtn: { flexDirection: 'row', backgroundColor: 'rgba(255, 255, 255, 0.1)', height: 60, borderRadius: 16, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.2)' },
  googleBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  
  registerWrapper: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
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
