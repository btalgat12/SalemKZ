import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

// Импортируем Firebase для смены пароля
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
import { collection, deleteField, doc, getDoc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, storage } from '../../firebaseConfig';

// Вспомогательная функция для конвертации URI файла в Blob через XMLHttpRequest
const uriToBlob = async (uri: string): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = function () {
      // Это вернет нативный Blob
      resolve(xhr.response as Blob);
    };
    xhr.onerror = function (e) {
      console.log(e);
      reject(new TypeError("Network request failed (uriToBlob)"));
    };
    // Обязательно указываем тип ответа 'blob'
    xhr.responseType = "blob";
    xhr.open("GET", uri, true);
    xhr.send(null);
  });
};

interface DocumentReviewState {
  status?: 'pending' | 'approved' | 'rejected';
  reason?: string;
  uploadedAt?: string;
}

interface NotificationItem {
  id: string;
  type?: 'booking' | 'document';
  title?: string;
  message?: string;
  createdAt?: string;
  isRead?: boolean;
}

// ================= СЛОВАРЬ ПЕРЕВОДОВ =================
const TRANSLATIONS: any = {
  'Қазақша': {
    guest: 'Маңғыстау қонағы',
    docsTitle: 'Менің құжаттарым (Қорғалған)',
    addPassport: 'Төлқұжат қосу',
    passportSaved: 'Төлқұжат (Сақталған)',
    addLicense: 'Куәлік қосу',
    licenseSaved: 'Жүргізуші куәлігі (Сақталған)',
    financeTitle: 'Қаржы',
    paymentCards: 'Төлем карталары',
    cardNumber: 'Карта нөмірі',
    expiry: 'Жарамдылық мерзімі',
    addCard: 'Карта қосу',
    settingsTitle: 'Баптаулар',
    onboarding: 'Нұсқаулық (Онбординг)',
    langSelection: 'Тілді таңдау',
    changePassword: 'Құпиясөзді өзгерту',
    logout: 'Аккаунттан шығу',
    cancel: 'Болдырмау',
    alertImportant: 'Маңызды сәт',
    alertDocLimit: 'Бұл құжатты қолданбаға тек БІР рет суретке түсіріп, сақтауға болады. Кадрдың тегіс және анық екеніне көз жеткізіңіз.\n\nКамераны ашу керек пе?',
    takePhoto: 'Суретке түсіру',
    error: 'Қате',
    needCamera: 'Камераға рұқсат қажет',
    success: 'Сәтті',
    docSaved: 'профильде сәтті сақталды.',
    docSentReview: 'Құжат тексеруге жіберілді.',
    docTooLarge: 'Файл тым үлкен. Құжатты жақынырақ әрі анық түсіріп көріңіз.',
    docReviewTitle: 'Құжаттарды тексеру',
    docReviewPending: 'Құжат тексерілуде',
    docReviewApproved: 'Құжат мақұлданды',
    docReviewRejected: 'Құжат қабылданбады',
    docReviewEmpty: 'Құжат әлі тексеруге жіберілген жоқ',
    docRejectReason: 'Себебі',
    profilePhoto: 'Профиль суреті',
    changeProfilePhoto: 'Суретті өзгерту',
    profilePhotoSaved: 'Профиль суреті сақталды.',
    profilePhotoUploadError: 'Суретті сақтау мүмкін болмады. Қайталап көріңіз.',
    needGallery: 'Галереяға рұқсат қажет',
    photoTooLarge: 'Сурет тым үлкен. Басқа суретті таңдаңыз.',
    savePdf: 'PDF ретінде сақтау',
    oldPassPlaceholder: 'Ескі құпиясөз',
    newPassPlaceholder: 'Жаңа құпиясөз (кемінде 6 таңба)',
    confirmPassPlaceholder: 'Жаңа құпиясөзді растаңыз',
    savePass: 'Құпиясөзді сақтау',
    passMismatch: 'Жаңа құпиясөздер сәйкес келмейді',
    passLength: 'Жаңа құпиясөз кемінде 6 таңбадан тұруы керек',
    userNotFound: 'Пайдаланушы табылмады. Қайта кіріп көріңіз.',
    passChanged: 'Құпиясөз сәтті өзгертілді!',
    wrongOldPass: 'Ескі құпиясөз қате енгізілді',
    tooManyRequests: 'Тым көп әрекет. Кейінірек қайталаңыз.',
    fillAllFields: 'Барлық өрістерді толтырыңыз',
    logoutConfirmDesc: 'Шыққыңыз келетініне сенімдісіз бе?',
    cardBound: 'Карта сәтті байланыстырылды!',
    docWord: 'Құжат',
    passportName: 'Төлқұжат',
    licenseName: 'Жүргізуші куәлігі',
    selectLangTitle: 'Тілді таңдаңыз',
    changePassTitle: 'Құпиясөзді өзгерту',
    bookingsTitle: 'Менің өтінімдерім',
    bookingsEmpty: 'Әзірге өтінімдер жоқ',
    notificationsTitle: 'Хабарламалар',
    notificationsEmpty: 'Әзірге хабарламалар жоқ',
    bookingCreated: 'Жіберілді',
    statusNew: 'Жаңа',
    statusProcessing: 'Өңделуде',
    statusConfirmed: 'Расталды',
    statusCancelled: 'Бас тартылды'
  },
  'Русский': {
    guest: 'Гость Мангистау',
    docsTitle: 'Мои документы (Защищено)',
    addPassport: 'Добавить паспорт',
    passportSaved: 'Скан паспорта (Сохранен)',
    addLicense: 'Добавить удостоверение',
    licenseSaved: 'Водительское (Сохранено)',
    financeTitle: 'Финансы',
    paymentCards: 'Платежные карты',
    cardNumber: 'Номер карты',
    expiry: 'Срок действия',
    addCard: 'Добавить карту',
    settingsTitle: 'Настройки',
    onboarding: 'Инструкция (Онбординг)',
    langSelection: 'Выбор языка',
    changePassword: 'Изменить пароль',
    logout: 'Выйти из аккаунта',
    cancel: 'Отмена',
    alertImportant: 'Важный момент',
    alertDocLimit: 'Сфотографировать и сохранить этот документ в приложение можно только ОДИН раз. Убедитесь, что кадр будет ровным и четким.\n\nОткрыть камеру?',
    takePhoto: 'Сфотографировать',
    error: 'Ошибка',
    needCamera: 'Нужен доступ к камере',
    success: 'Успешно',
    docSaved: 'успешно сохранен в вашем профиле.',
    docSentReview: 'Документ отправлен на проверку.',
    docTooLarge: 'Файл слишком большой. Попробуйте переснять документ ближе и четче.',
    docReviewTitle: 'Проверка документов',
    docReviewPending: 'Документ на проверке',
    docReviewApproved: 'Документ одобрен',
    docReviewRejected: 'Документ отклонен',
    docReviewEmpty: 'Документ еще не отправлен на проверку',
    docRejectReason: 'Причина',
    profilePhoto: 'Фото профиля',
    changeProfilePhoto: 'Изменить фото',
    profilePhotoSaved: 'Фото профиля сохранено.',
    profilePhotoUploadError: 'Не удалось сохранить фото. Попробуйте еще раз.',
    needGallery: 'Нужен доступ к галерее',
    photoTooLarge: 'Фото слишком большое. Выберите другое изображение.',
    savePdf: 'Сохранить в PDF',
    oldPassPlaceholder: 'Старый пароль',
    newPassPlaceholder: 'Новый пароль (минимум 6 символов)',
    confirmPassPlaceholder: 'Подтвердите новый пароль',
    savePass: 'Сохранить пароль',
    passMismatch: 'Новые пароли не совпадают',
    passLength: 'Новый пароль должен быть не менее 6 символов',
    userNotFound: 'Пользователь не найден. Перезайдите в аккаунт.',
    passChanged: 'Пароль успешно изменен!',
    wrongOldPass: 'Текущий (старый) пароль введен неверно',
    tooManyRequests: 'Слишком много попыток. Попробуйте позже.',
    fillAllFields: 'Пожалуйста, заполните все поля',
    logoutConfirmDesc: 'Вы уверены, что хотите выйти?',
    cardBound: 'Карта успешно привязана!',
    docWord: 'Документ',
    passportName: 'Скан паспорта',
    licenseName: 'Водительское удостоверение',
    selectLangTitle: 'Выберите язык',
    changePassTitle: 'Изменение пароля',
    bookingsTitle: 'Мои заявки',
    bookingsEmpty: 'У вас пока нет заявок',
    notificationsTitle: 'Уведомления',
    notificationsEmpty: 'Уведомлений пока нет',
    bookingCreated: 'Отправлена',
    statusNew: 'Новая',
    statusProcessing: 'В обработке',
    statusConfirmed: 'Подтверждено',
    statusCancelled: 'Отменено'
  },
  'English': {
    guest: 'Mangystau Guest',
    docsTitle: 'My Documents (Secured)',
    addPassport: 'Add Passport',
    passportSaved: 'Passport Scan (Saved)',
    addLicense: 'Add Driver License',
    licenseSaved: 'Driver License (Saved)',
    financeTitle: 'Finance',
    paymentCards: 'Payment Cards',
    cardNumber: 'Card Number',
    expiry: 'Expiry Date',
    addCard: 'Add Card',
    settingsTitle: 'Settings',
    onboarding: 'Instructions (Onboarding)',
    langSelection: 'Language',
    changePassword: 'Change Password',
    logout: 'Log out',
    cancel: 'Cancel',
    alertImportant: 'Important',
    alertDocLimit: 'You can photograph and save this document in the app only ONCE. Make sure the frame is level and clear.\n\nOpen camera?',
    takePhoto: 'Take Photo',
    error: 'Error',
    needCamera: 'Camera access required',
    success: 'Success',
    docSaved: 'successfully saved in your profile.',
    docSentReview: 'Document sent for review.',
    docTooLarge: 'The file is too large. Try retaking the document closer and clearer.',
    docReviewTitle: 'Document review',
    docReviewPending: 'Document is under review',
    docReviewApproved: 'Document approved',
    docReviewRejected: 'Document rejected',
    docReviewEmpty: 'No document has been submitted for review yet',
    docRejectReason: 'Reason',
    profilePhoto: 'Profile photo',
    changeProfilePhoto: 'Change photo',
    profilePhotoSaved: 'Profile photo saved.',
    profilePhotoUploadError: 'Could not save the photo. Please try again.',
    needGallery: 'Gallery access required',
    photoTooLarge: 'The photo is too large. Choose another image.',
    savePdf: 'Save as PDF',
    oldPassPlaceholder: 'Old password',
    newPassPlaceholder: 'New password (min 6 chars)',
    confirmPassPlaceholder: 'Confirm new password',
    savePass: 'Save password',
    passMismatch: 'New passwords do not match',
    passLength: 'New password must be at least 6 chars',
    userNotFound: 'User not found. Please re-login.',
    passChanged: 'Password changed successfully!',
    wrongOldPass: 'Current (old) password is incorrect',
    tooManyRequests: 'Too many attempts. Try again later.',
    fillAllFields: 'Please fill in all fields',
    logoutConfirmDesc: 'Are you sure you want to log out?',
    cardBound: 'Card successfully linked!',
    docWord: 'Document',
    passportName: 'Passport Scan',
    licenseName: 'Driver License',
    selectLangTitle: 'Select Language',
    changePassTitle: 'Change Password',
    bookingsTitle: 'My requests',
    bookingsEmpty: 'You do not have any requests yet',
    notificationsTitle: 'Notifications',
    notificationsEmpty: 'You do not have any notifications yet',
    bookingCreated: 'Sent',
    statusNew: 'New',
    statusProcessing: 'Processing',
    statusConfirmed: 'Confirmed',
    statusCancelled: 'Cancelled'
  }
};
// =====================================================

export default function ProfileScreen() {
  const router = useRouter(); 

  // Модалки
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [passModalVisible, setPassModalVisible] = useState(false);
  const [currentLang, setCurrentLang] = useState('Русский');
  
  // Текущий словарь
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS['Русский'];

  // Состояния для смены пароля
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Имя пользователя
  const [userName, setUserName] = useState('Qonaq');
  const [profilePhotoUri, setProfilePhotoUri] = useState<string | null>(null);

  // Флаг загрузки
  const [isProcessingDoc, setIsProcessingDoc] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  // СОСТОЯНИЯ ДЛЯ ХРАНЕНИЯ ДОКУМЕНТОВ
  const [passportUri, setPassportUri] = useState<string | null>(null);
  const [licenseUri, setLicenseUri] = useState<string | null>(null);
  const [documentReview, setDocumentReview] = useState<DocumentReviewState | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Состояния для окна просмотра документа
  const [viewImageUri, setViewImageUri] = useState<string | null>(null);
  const [viewImageName, setViewImageName] = useState<string>('');

  // Раскрывающаяся платежная карта
  const [cardsExpanded, setCardsExpanded] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  // Загрузка имени, языка и сохраненных документов при открытии экрана
  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        try {
          // Грузим язык
          const savedLang = await AsyncStorage.getItem('@app_language');
          if (savedLang) setCurrentLang(savedLang);

          // Грузим имя
          const storedName = await AsyncStorage.getItem('@user_first_name');
          setUserName(storedName || 'Qonaq');

          const user = auth.currentUser;
          if (user) {
            const safeUserId = user.uid;

            // Грузим сохраненные документы ИМЕННО для текущего пользователя
            const pUri = await AsyncStorage.getItem(`@saved_passport_${safeUserId}`);
            const lUri = await AsyncStorage.getItem(`@saved_license_${safeUserId}`);
            const avatarUri = await AsyncStorage.getItem(`@profile_photo_${safeUserId}`);
            
            // Обязательно обновляем стейт (если ключа нет, ставим null, чтобы скрыть чужое фото)
            setPassportUri(pUri || null);
            setLicenseUri(lUri || null);
            setProfilePhotoUri(avatarUri || null);

            const userDocSnap = await getDoc(doc(db, 'users', user.uid));
            if (userDocSnap.exists()) {
              const userData = userDocSnap.data();
              if (typeof userData.profilePhotoUrl === 'string' && userData.profilePhotoUrl) {
                setProfilePhotoUri(userData.profilePhotoUrl);
                await AsyncStorage.setItem(`@profile_photo_${safeUserId}`, userData.profilePhotoUrl);
              }
              setDocumentReview({
                status: userData.documentStatus,
                reason: userData.documentRejectReason,
                uploadedAt: userData.documentUploadedAt,
              });
            } else {
              setDocumentReview(null);
            }

            const notificationsQuery = query(
              collection(db, 'notifications'),
              where('userId', '==', user.uid)
            );
            const notificationsSnapshot = await getDocs(notificationsQuery);
            const loadedNotifications = notificationsSnapshot.docs
              .map((doc) => ({ id: doc.id, ...doc.data() } as NotificationItem))
              .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
              .slice(0, 5);
            setNotifications(loadedNotifications);
          } else {
            // Если никто не авторизован - очищаем документы с экрана
            setPassportUri(null);
            setLicenseUri(null);
            setProfilePhotoUri(null);
            setDocumentReview(null);
            setNotifications([]);
          }
        } catch (error) {
          console.error("Ошибка загрузки данных:", error);
        }
      };
      loadData();
    }, [])
  );

  // Смена языка
  const changeLanguage = async (lang: string) => {
    setCurrentLang(lang);
    setLangModalVisible(false);
    await AsyncStorage.setItem('@app_language', lang);
  };

  const handleProfilePhotoPress = async () => {
    if (isUploadingAvatar) return;
    setIsUploadingAvatar(true);

    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error(t.userNotFound);
      }

      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t.error, t.needGallery);
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.55,
      });

      if (result.canceled || !result.assets[0]?.uri) {
        return;
      }

      const imageUri = result.assets[0].uri;
      const imageBlob = Platform.OS === 'web'
        ? await fetch(imageUri).then((response) => response.blob())
        : await uriToBlob(imageUri);

      if (imageBlob.size > 5 * 1024 * 1024) {
        throw new Error(t.photoTooLarge);
      }

      const safeUserId = user.uid;
      const storagePath = `avatars/${safeUserId}/profile-${Date.now()}.jpg`;
      const avatarRef = ref(storage, storagePath);

      await uploadBytes(avatarRef, imageBlob, {
        contentType: 'image/jpeg',
      });

      const photoUrl = await getDownloadURL(avatarRef);

      await updateDoc(doc(db, 'users', safeUserId), {
        profilePhotoUrl: photoUrl,
        profilePhotoPath: storagePath,
        profilePhotoUpdatedAt: new Date().toISOString(),
      });

      await AsyncStorage.setItem(`@profile_photo_${safeUserId}`, photoUrl);
      setProfilePhotoUri(photoUrl);
      Alert.alert(t.success, t.profilePhotoSaved);
    } catch (error: any) {
      console.error('Ошибка при сохранении фото профиля:', error);
      Alert.alert(t.error, error?.message || t.profilePhotoUploadError);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // ЛОГИКА НАЖАТИЯ НА ДОКУМЕНТ
  const handleDocumentPress = (type: 'passport' | 'license', docName: string) => {
    const savedUri = type === 'passport' ? passportUri : licenseUri;

    // ЕСЛИ ДОКУМЕНТ УЖЕ СОХРАНЕН -> ОТКРЫВАЕМ ПРОСМОТР
    if (savedUri) {
      setViewImageUri(savedUri);
      setViewImageName(docName);
      return;
    }

    // ЕСЛИ НЕТ -> ПОКАЗЫВАЕМ СТРОГОЕ ПРЕДУПРЕЖДЕНИЕ
    Alert.alert(
      t.alertImportant,
      t.alertDocLimit,
      [
        { text: t.cancel, style: 'cancel' },
        { text: t.takePhoto, onPress: () => openCameraAndSave(type, docName) }
      ]
    );
  };

  // ЛОГИКА КАМЕРЫ И ВЕЧНОГО СОХРАНЕНИЯ (ИСПРАВЛЕННАЯ ДЛЯ ANDROID)
  const openCameraAndSave = async (type: 'passport' | 'license', docName: string) => {
    if (isProcessingDoc) return;
    setIsProcessingDoc(true);

    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t.error, t.needCamera);
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.45,
      });

      if (!result.canceled && result.assets[0].uri) {
        const tempUri = result.assets[0].uri;
        
        const user = auth.currentUser;
        if (!user) {
          throw new Error(t.userNotFound);
        }
        
        const safeUserId = user.uid;

        // Формируем уникальное имя файла для локального хранения
        const fileName = `${type}_${safeUserId}.jpg`;
        const permanentUri = Platform.OS === 'web'
          ? tempUri
          : `${FileSystem.documentDirectory}${fileName}`;

        // Уникальный путь в Firebase Storage
        const storagePath = `documents/${safeUserId}/${type}-${Date.now()}.jpg`;
        const documentRef = ref(storage, storagePath);

        let imageBlob: Blob;

        // ПРАВКА: УНИВЕРСАЛЬНАЯ КОНВЕРТАЦИЯ В BLOB БЕЗ base64
        if (Platform.OS === 'web') {
          // Для веб-версии
          const response = await fetch(tempUri);
          imageBlob = await response.blob();
        } else {
          // Для нативных платформ: Сначала копируем локально (для UX)
          await FileSystem.copyAsync({
            from: tempUri,
            to: permanentUri
          });

          // А ТЕПЕРЬ ПОЛУЧАЕМ BLOB НАПРЯМУЮ ИЗ ФАЙЛА (ЭТО РЕШАЕТ ОШИБКУ)
          imageBlob = await uriToBlob(permanentUri);
        }

        // Проверка размера (блоб удобнее всего проверять в байтах)
        if (imageBlob.size > 7 * 1024 * 1024) { // 7 МБ
          throw new Error(t.docTooLarge);
        }

        // Загружаем Blob. Firebase обожает блобы.
        await uploadBytes(documentRef, imageBlob, {
          contentType: 'image/jpeg',
        });

        const documentUrl = await getDownloadURL(documentRef);

        await updateDoc(doc(db, 'users', safeUserId), {
          [type === 'passport' ? 'passportUrl' : 'driverLicenseUrl']: documentUrl,
          [type === 'passport' ? 'passportPath' : 'driverLicensePath']: storagePath,
          // Убираем старое поле base64, если оно было
          [type === 'passport' ? 'passportBase64' : 'driverLicenseBase64']: deleteField(),
          [type === 'passport' ? 'passportFileName' : 'driverLicenseFileName']: fileName,
          documentStatus: 'pending',
          documentRejectReason: '',
          documentUploadedAt: new Date().toISOString(),
        });

        // Сохраняем в память телефона с уникальным ключом пользователя
        if (type === 'passport') {
          await AsyncStorage.setItem(`@saved_passport_${safeUserId}`, permanentUri);
          setPassportUri(permanentUri);
        } else {
          await AsyncStorage.setItem(`@saved_license_${safeUserId}`, permanentUri);
          setLicenseUri(permanentUri);
        }

        Alert.alert(t.success, `${docName} ${t.docSaved} ${t.docSentReview}`);
      }
    } catch (error: any) {
      // Добавим детальный лог в терминал для отладки
      console.error("Ошибка при сохранении документа:", error);
      Alert.alert(t.error, `${error.message}`);
    } finally {
      setIsProcessingDoc(false);
    }
  };

  // ЭКСПОРТ В PDF ИЗ ОКНА ПРОСМОТРА
  const exportToPdf = async () => {
    if (!viewImageUri) return;
    try {
      const base64 = await FileSystem.readAsStringAsync(viewImageUri, {
        encoding: 'base64', 
      });

      const htmlContent = `
        <html>
          <head>
            <style>
              @page { margin: 20px; }
              body { margin: 0; padding: 20px; font-family: sans-serif; display: flex; flex-direction: column; align-items: center; background-color: #ffffff; }
              .header { width: 100%; text-align: center; font-size: 24px; color: #0D2B2B; padding-bottom: 15px; margin-bottom: 25px; border-bottom: 2px solid #C9A84C; font-weight: bold; }
              img { width: 100%; max-width: 100%; height: auto; border-radius: 8px; }
            </style>
          </head>
          <body>
            <div class="header">${t.docWord}: ${viewImageName}</div>
            <img src="data:image/jpeg;base64,${base64}" />
          </body>
        </html>
      `;

      await Print.printAsync({ html: htmlContent });
    } catch (error: any) {
      Alert.alert(t.error, error.message);
    }
  };

  const handleSavePassword = async () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      Alert.alert(t.error, t.fillAllFields);
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert(t.error, t.passMismatch);
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert(t.error, t.passLength);
      return;
    }

    const user = auth.currentUser;
    if (!user || !user.email) {
      Alert.alert(t.error, t.userNotFound);
      return;
    }

    try {
      const credential = EmailAuthProvider.credential(user.email, oldPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);

      Alert.alert(t.success, t.passChanged);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPassModalVisible(false);
      
    } catch (error: any) {
      if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        Alert.alert(t.error, t.wrongOldPass);
      } else if (error.code === 'auth/too-many-requests') {
        Alert.alert(t.error, t.tooManyRequests);
      } else {
        Alert.alert(t.error, error.message);
      }
    }
  };

  const formatCardNumber = (text: string) => {
    const cleaned = text.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = cleaned.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) { parts.push(match.substring(i, i + 4)); }
    if (parts.length > 0) setCardNumber(parts.join(' ')); else setCardNumber(cleaned);
  };

  const handleLogout = () => {
    Alert.alert(
      t.logout,
      t.logoutConfirmDesc,
      [
        { text: t.cancel, style: 'cancel' },
        { 
          text: t.logout, 
          style: 'destructive',
          onPress: async () => {
            await auth.signOut();
            await AsyncStorage.removeItem('@user_first_name');
            router.replace('/screens/auth'); 
          }
        }
      ]
    );
  };

  const getDocumentReviewLabel = () => {
    switch (documentReview?.status) {
      case 'approved': return t.docReviewApproved;
      case 'rejected': return t.docReviewRejected;
      case 'pending': return t.docReviewPending;
      default: return t.docReviewEmpty;
    }
  };

  const getDocumentReviewStyle = () => {
    switch (documentReview?.status) {
      case 'approved': return styles.documentStatusApproved;
      case 'rejected': return styles.documentStatusRejected;
      case 'pending': return styles.documentStatusPending;
      default: return styles.documentStatusEmpty;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.avatarContainer}
            activeOpacity={0.82}
            onPress={handleProfilePhotoPress}
            accessibilityRole="button"
            accessibilityLabel={t.changeProfilePhoto}
          >
            {profilePhotoUri ? (
              <Image source={{ uri: profilePhotoUri }} style={styles.avatarImage} />
            ) : (
              <Ionicons name="person" size={40} color="#C9A84C" />
            )}
            <View style={styles.avatarEditBadge}>
              {isUploadingAvatar ? (
                <ActivityIndicator size="small" color="#0D2B2B" />
              ) : (
                <Ionicons name="camera" size={16} color="#0D2B2B" />
              )}
            </View>
          </TouchableOpacity>
          <Text style={styles.name}>{userName}</Text>
          <Text style={styles.subtitle}>{t.guest}</Text>
          <Text style={styles.avatarHint}>{t.changeProfilePhoto}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.notificationsTitle}</Text>
          {notifications.length === 0 ? (
            <View style={styles.emptyBookingsBox}>
              <Ionicons name="notifications-outline" size={24} color="#94A3B8" />
              <Text style={styles.emptyBookingsText}>{t.notificationsEmpty}</Text>
            </View>
          ) : (
            notifications.map((notification) => (
              <View key={notification.id} style={styles.notificationCard}>
                <View style={styles.notificationIcon}>
                  <Ionicons
                    name={notification.type === 'document' ? 'shield-checkmark' : 'receipt'}
                    size={20}
                    color="#0D2B2B"
                  />
                </View>
                <View style={styles.notificationBody}>
                  <Text style={styles.notificationTitle}>{notification.title || t.notificationsTitle}</Text>
                  <Text style={styles.notificationMessage}>{notification.message || '—'}</Text>
                  <Text style={styles.notificationDate}>{notification.createdAt ? notification.createdAt.slice(0, 10) : '—'}</Text>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.docsTitle}</Text>

          <View style={[styles.documentStatusCard, getDocumentReviewStyle()]}>
            <View style={styles.documentStatusHeader}>
              <Ionicons
                name={documentReview?.status === 'approved' ? 'shield-checkmark' : documentReview?.status === 'rejected' ? 'alert-circle' : 'time'}
                size={22}
                color="#0D2B2B"
              />
              <View style={styles.documentStatusTextBox}>
                <Text style={styles.documentStatusTitle}>{t.docReviewTitle}</Text>
                <Text style={styles.documentStatusText}>{getDocumentReviewLabel()}</Text>
              </View>
            </View>
            {documentReview?.status === 'rejected' && !!documentReview.reason && (
              <Text style={styles.documentRejectReason}>{t.docRejectReason}: {documentReview.reason}</Text>
            )}
          </View>
          
          <TouchableOpacity style={styles.menuItem} activeOpacity={0.8} onPress={() => handleDocumentPress('passport', t.passportName)}>
            <View style={styles.menuIcon}>
              {isProcessingDoc ? <ActivityIndicator color="#C9A84C" /> : <Ionicons name="id-card" size={20} color="#C9A84C" />}
            </View>
            <Text style={styles.menuText}>{passportUri ? t.passportSaved : t.addPassport}</Text>
            <Ionicons name={passportUri ? "checkmark-circle" : "camera"} size={22} color={passportUri ? "#10B981" : "#94A3B8"} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} activeOpacity={0.8} onPress={() => handleDocumentPress('license', t.licenseName)}>
            <View style={styles.menuIcon}>
              {isProcessingDoc ? <ActivityIndicator color="#C9A84C" /> : <Ionicons name="car" size={20} color="#C9A84C" />}
            </View>
            <Text style={styles.menuText}>{licenseUri ? t.licenseSaved : t.addLicense}</Text>
            <Ionicons name={licenseUri ? "checkmark-circle" : "camera"} size={22} color={licenseUri ? "#10B981" : "#94A3B8"} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.financeTitle}</Text>
          
          <TouchableOpacity 
            style={[styles.menuItem, cardsExpanded && styles.menuItemActive]} 
            activeOpacity={0.8} 
            onPress={() => setCardsExpanded(!cardsExpanded)}
          >
            <View style={styles.menuIcon}><Ionicons name="card" size={20} color="#C9A84C" /></View>
            <Text style={styles.menuText}>{t.paymentCards}</Text>
            <Ionicons name={cardsExpanded ? "chevron-up" : "chevron-down"} size={20} color="#94A3B8" />
          </TouchableOpacity>

          {cardsExpanded && (
            <View style={styles.cardFormContainer}>
              <Text style={styles.formLabel}>{t.cardNumber}</Text>
              <TextInput style={styles.cardInput} placeholder="0000 0000 0000 0000" placeholderTextColor="#64748B" keyboardType="numeric" maxLength={19} value={cardNumber} onChangeText={formatCardNumber} />
              <View style={styles.rowInputs}>
                <View style={{ flex: 1, marginRight: 10 }}>
                  <Text style={styles.formLabel}>{t.expiry}</Text>
                  <TextInput style={styles.cardInput} placeholder="MM/YY" placeholderTextColor="#64748B" keyboardType="numeric" maxLength={5} value={cardExpiry} onChangeText={setCardExpiry} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>CVV</Text>
                  <TextInput style={styles.cardInput} placeholder="000" placeholderTextColor="#64748B" keyboardType="numeric" maxLength={3} secureTextEntry value={cardCvv} onChangeText={setCardCvv} />
                </View>
              </View>
              <TouchableOpacity style={styles.saveCardBtn} onPress={() => Alert.alert(t.success, t.cardBound)}>
                <Text style={styles.saveCardBtnText}>{t.addCard}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.settingsTitle}</Text>
          
          <TouchableOpacity style={styles.menuItem} activeOpacity={0.8} onPress={() => router.push('/screens/onboarding' as any)}>
            <View style={styles.menuIcon}><Ionicons name="help-circle" size={20} color="#C9A84C" /></View>
            <Text style={styles.menuText}>{t.onboarding}</Text>
            <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} activeOpacity={0.8} onPress={() => setLangModalVisible(true)}>
            <View style={styles.menuIcon}><Ionicons name="language" size={20} color="#C9A84C" /></View>
            <Text style={styles.menuText}>{t.langSelection}</Text>
            <Text style={styles.menuValue}>{currentLang}</Text>
            <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} activeOpacity={0.8} onPress={() => setPassModalVisible(true)}>
            <View style={styles.menuIcon}><Ionicons name="lock-closed" size={20} color="#C9A84C" /></View>
            <Text style={styles.menuText}>{t.changePassword}</Text>
            <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.logoutButton} activeOpacity={0.8} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="#EF4444" />
          <Text style={styles.logoutText}>{t.logout}</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* ПОЛНОЭКРАННЫЙ ПРОСМОТР ДОКУМЕНТА */}
      <Modal visible={!!viewImageUri} transparent animationType="fade">
        <View style={styles.viewerOverlay}>
          <TouchableOpacity style={styles.viewerClose} onPress={() => setViewImageUri(null)}>
            <Ionicons name="close-circle" size={40} color="#FFFFFF" />
          </TouchableOpacity>
          
          <Text style={styles.viewerTitle}>{viewImageName}</Text>
          
          {viewImageUri && (
            <Image source={{ uri: viewImageUri }} style={styles.viewerImage} resizeMode="contain" />
          )}

          <TouchableOpacity style={styles.exportPdfBtn} onPress={exportToPdf}>
            <Ionicons name="document-text" size={24} color="#0D2B2B" />
            <Text style={styles.exportPdfText}>{t.savePdf}</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <Modal visible={langModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t.selectLangTitle}</Text>
            <TouchableOpacity style={styles.modalBtn} onPress={() => changeLanguage('Қазақша')}><Text style={styles.modalBtnText}>🇰🇿 Қазақша</Text></TouchableOpacity>
            <TouchableOpacity style={styles.modalBtn} onPress={() => changeLanguage('Русский')}><Text style={styles.modalBtnText}>🇷🇺 Русский</Text></TouchableOpacity>
            <TouchableOpacity style={styles.modalBtn} onPress={() => changeLanguage('English')}><Text style={styles.modalBtnText}>🇬🇧 English</Text></TouchableOpacity>
            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setLangModalVisible(false)}><Text style={styles.modalCancelText}>{t.cancel}</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={passModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t.changePassTitle}</Text>
            <TextInput style={styles.input} placeholder={t.oldPassPlaceholder} placeholderTextColor="#94A3B8" secureTextEntry value={oldPassword} onChangeText={setOldPassword} />
            <TextInput style={styles.input} placeholder={t.newPassPlaceholder} placeholderTextColor="#94A3B8" secureTextEntry value={newPassword} onChangeText={setNewPassword} />
            <TextInput style={styles.input} placeholder={t.confirmPassPlaceholder} placeholderTextColor="#94A3B8" secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} />
            <TouchableOpacity style={styles.saveBtn} onPress={handleSavePassword}><Text style={styles.saveBtnText}>{t.savePass}</Text></TouchableOpacity>
            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => { setPassModalVisible(false); setOldPassword(''); setNewPassword(''); setConfirmPassword(''); }}><Text style={styles.modalCancelText}>{t.cancel}</Text></TouchableOpacity>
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
  avatarContainer: { width: 92, height: 92, borderRadius: 46, backgroundColor: '#1A3F3F', justifyContent: 'center', alignItems: 'center', marginBottom: 16, borderWidth: 2, borderColor: '#C9A84C' },
  avatarImage: { width: '100%', height: '100%', borderRadius: 46 },
  avatarEditBadge: { position: 'absolute', right: -2, bottom: 2, width: 30, height: 30, borderRadius: 15, backgroundColor: '#C9A84C', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#0D2B2B' },
  name: { fontSize: 24, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#94A3B8' },
  avatarHint: { color: '#C9A84C', fontSize: 13, fontWeight: '700', marginTop: 8 },
  section: { paddingHorizontal: 20, paddingTop: 25 },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 15 },

  documentStatusCard: { padding: 14, borderRadius: 16, marginBottom: 12, borderWidth: 1 },
  documentStatusHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  documentStatusTextBox: { flex: 1 },
  documentStatusTitle: { color: '#0D2B2B', fontSize: 13, fontWeight: '800', textTransform: 'uppercase' },
  documentStatusText: { color: '#0D2B2B', fontSize: 16, fontWeight: '900', marginTop: 2 },
  documentRejectReason: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', marginTop: 10 },
  documentStatusPending: { backgroundColor: '#C9A84C', borderColor: 'rgba(201, 168, 76, 0.5)' },
  documentStatusApproved: { backgroundColor: '#10B981', borderColor: 'rgba(16, 185, 129, 0.5)' },
  documentStatusRejected: { backgroundColor: '#EF4444', borderColor: 'rgba(239, 68, 68, 0.5)' },
  documentStatusEmpty: { backgroundColor: '#94A3B8', borderColor: 'rgba(148, 163, 184, 0.5)' },

  notificationCard: { flexDirection: 'row', gap: 12, backgroundColor: '#1A3F3F', padding: 14, borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(201, 168, 76, 0.16)' },
  notificationIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#C9A84C', alignItems: 'center', justifyContent: 'center' },
  notificationBody: { flex: 1 },
  notificationTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  notificationMessage: { color: '#CBD5E1', fontSize: 14, lineHeight: 20, marginTop: 4 },
  notificationDate: { color: '#64748B', fontSize: 12, fontWeight: '700', marginTop: 6 },

  emptyBookingsBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A3F3F', padding: 16, borderRadius: 16, gap: 10 },
  emptyBookingsText: { color: '#94A3B8', fontSize: 15, fontWeight: '600' },
  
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

  // СТИЛИ ПРОСМОТРЩИКА ДОКУМЕНТОВ
  viewerOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.95)', justifyContent: 'center', alignItems: 'center' },
  viewerClose: { position: 'absolute', top: Platform.OS === 'ios' ? 60 : 40, right: 20, zIndex: 10, padding: 10 },
  viewerTitle: { position: 'absolute', top: Platform.OS === 'ios' ? 70 : 50, color: '#C9A84C', fontSize: 18, fontWeight: 'bold' },
  viewerImage: { width: '90%', height: '70%', borderRadius: 12 },
  exportPdfBtn: { position: 'absolute', bottom: 50, backgroundColor: '#C9A84C', paddingVertical: 16, paddingHorizontal: 24, borderRadius: 16, flexDirection: 'row', alignItems: 'center' },
  exportPdfText: { color: '#0D2B2B', fontSize: 16, fontWeight: 'bold', marginLeft: 8 },
});
