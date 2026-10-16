import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { addDoc, collection, doc, getDoc, getDocs, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  ArrowUpRight,
  Bell,
  BedDouble,
  BookOpen,
  CalendarDays,
  Camera,
  CarFront,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Compass,
  CreditCard,
  ExternalLink,
  FileText,
  Globe2,
  Heart,
  Home,
  Landmark,
  Languages,
  Leaf,
  LocateFixed,
  LockKeyhole,
  LogOut,
  Map,
  MapPin,
  MapPinned,
  Menu,
  MessageCircle,
  Mountain,
  Navigation,
  Phone,
  Plus,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
  Store,
  Utensils,
  UserRound,
  Waves,
  X,
} from 'lucide-react';
import { auth, db, storage } from './firebase';
import './styles.css';

type Language = 'ru' | 'kk' | 'en';
type View = 'home' | 'places' | 'services' | 'map' | 'phrasebook' | 'tips' | 'laws' | 'profile';
type CategoryId = 'all' | 'nature' | 'holyPlaces' | 'canyons' | 'beaches' | 'history' | 'nearbyRoutes';

const REGIONS = [
  'Мангистауская область',
  'г. Астана',
  'г. Алматы',
  'г. Шымкент',
  'Абайская область',
  'Акмолинская область',
  'Актюбинская область',
  'Алматинская область',
  'Атырауская область',
  'Восточно-Казахстанская область',
  'Жамбылская область',
  'Жетысуская область',
  'Западно-Казахстанская область',
  'Карагандинская область',
  'Костанайская область',
  'Кызылординская область',
  'Павлодарская область',
  'Северо-Казахстанская область',
  'Туркестанская область',
  'Улытауская область',
];

const copy = {
  ru: {
    home: 'Главная', places: 'Интересные места', services: 'Сервисы и бронирование', map: 'Карта регионов', phrasebook: 'Разговорник', tips: 'Советы и энциклопедия', laws: 'Законы и право', profile: 'Профиль', signInTitle: 'Вход в Salem KZ', createAccountTitle: 'Создание аккаунта', email: 'Email', password: 'Пароль', createAccountAction: 'Зарегистрироваться', switchToCreate: 'Нет аккаунта? Создать', switchToLogin: 'Уже есть аккаунт? Войти',
    welcome: 'Добро пожаловать', homeLead: 'Откройте Казахстан по-своему', homeText: 'Идеи для маршрута, местные сервисы и важная информация путешественнику в одном цифровом путеводителе.', chooseRegion: 'Ваш регион', sos: 'Экстренная помощь', sosText: 'Координаты и вызов служб', guideMenu: 'Меню путеводителя', quickPlaces: 'Интересные места', quickPlacesText: 'Природа, история и маршруты рядом', quickPhrase: 'Разговорник', quickPhraseText: 'Казахские фразы с транскрипцией', quickLaws: 'Законы и право', quickLawsText: 'Правила для иностранных гостей', quickMap: 'Карта регионов', quickMapText: 'Найдите маршрут и своё положение', tipsShort: 'Подготовьтесь к путешествию', tipsText: 'Советы о природе, кухне, традициях и безопасности.', servicesShort: 'Бронируйте напрямую', servicesText: 'Ночлег, джип-туры, такси, гиды и рестораны.', open: 'Открыть', recommended: 'Рекомендуемое', allPlaces: 'Все места', search: 'Поиск по названию или адресу', details: 'Подробнее', route: 'Мой маршрут', routeText: 'Сохранённых мест', all: 'Все', nature: 'Природа', holyPlaces: 'Святые места', canyons: 'Каньоны', beaches: 'Пляжи', history: 'История', nearbyRoutes: 'Маршруты рядом', booking: 'Бронирование', allServices: 'Все услуги', stay: 'Ночлег', tours: 'Джип-туры / Такси', food: 'Еда', guide: 'Гид', book: 'Забронировать', available: 'Свободно', bookings: 'Мои заявки', noBookings: 'Здесь появятся ваши заявки на туры, отели и сервисы.', mapLead: 'Исследуйте регионы Казахстана', locate: 'Где я', locating: 'Определяем местоположение...', coordinates: 'Ваши координаты', openMap: 'Открыть в Google Maps', mapHint: 'Выберите регион или разрешите браузеру определить ваше положение.', phraseLead: 'Говорите увереннее в поездке', phraseText: 'Полезные фразы на русском, казахском и английском.', searchPhrase: 'Поиск фразы', transcription: 'Транскрипция', tipsLead: 'Знания, которые делают поездку легче', lawsLead: 'Важная информация для гостей Казахстана', emergency: 'Экстренные службы', rescue: 'Служба спасения', police: 'Полиция', ambulance: 'Скорая помощь', profileLead: 'Ваш путешественник', guest: 'Гость Salem KZ', notifications: 'Уведомления', documents: 'Документы', documentStatus: 'Проверка документов', pending: 'На проверке', approved: 'Одобрено', rejected: 'Отклонено', passport: 'Паспорт', driverLicense: 'Водительские права', uploadDocument: 'Загрузить документ', viewDocument: 'Открыть документ', noDocuments: 'Документы ещё не загружены', documentReason: 'Причина отклонения', noNotifications: 'Уведомлений пока нет', latestNotifications: 'Последние уведомления', documentUploadHint: 'Изображение до 7 МБ', settings: 'Настройки', language: 'Язык приложения', addPhoto: 'Добавить фото', login: 'Войти в аккаунт', signOut: 'Выйти', privacy: 'Данные хранятся в вашем профиле Salem KZ.', noData: 'Пока нет данных для выбранного региона.', back: 'Назад', close: 'Закрыть', today: 'Сегодня', online: 'Онлайн', saved: 'Сохранено', use: 'Использовать', readMore: 'Читать далее', '20regions': '20 регионов', '24/7': 'Поддержка 24/7', '1click': 'Бронирование в 1 клик',
  },
  kk: {
    home: 'Басты бет', places: 'Қызықты орындар', services: 'Қызметтер және брондау', map: 'Аймақ картасы', phrasebook: 'Тілашар', tips: 'Кеңестер және энциклопедия', laws: 'Заңдар және құқық', profile: 'Профиль', signInTitle: 'Salem KZ жүйесіне кіру', createAccountTitle: 'Аккаунт жасау', email: 'Email', password: 'Құпиясөз', createAccountAction: 'Тіркелу', switchToCreate: 'Аккаунтыңыз жоқ па? Тіркелу', switchToLogin: 'Аккаунтыңыз бар ма? Кіру', welcome: 'Қош келдіңіз', homeLead: 'Қазақстанды өз жолыңызбен ашыңыз', homeText: 'Бағыт идеялары, жергілікті қызметтер және саяхатшыға маңызды ақпарат бір цифрлық жолсілтегіште.', chooseRegion: 'Аймағыңыз', sos: 'Шұғыл көмек', sosText: 'Координаталар және қызметтерге қоңырау', guideMenu: 'Жолсілтегіш мәзірі', quickPlaces: 'Қызықты орындар', quickPlacesText: 'Табиғат, тарих және жақын бағыттар', quickPhrase: 'Тілашар', quickPhraseText: 'Транскрипциясы бар қазақша сөздер', quickLaws: 'Заңдар және құқық', quickLawsText: 'Шетелдік қонақтарға арналған ережелер', quickMap: 'Аймақ картасы', quickMapText: 'Бағыт пен орналасқан жерді табыңыз', tipsShort: 'Саяхатқа дайындалыңыз', tipsText: 'Табиғат, асхана, дәстүр және қауіпсіздік туралы кеңестер.', servicesShort: 'Тікелей брондаңыз', servicesText: 'Түнеу, джип-турлар, такси, гидтер және мейрамханалар.', open: 'Ашу', recommended: 'Ұсынылған', allPlaces: 'Барлық орындар', search: 'Атауы немесе мекенжайы бойынша іздеу', details: 'Толығырақ', route: 'Менің бағытым', routeText: 'Сақталған орын', all: 'Барлығы', nature: 'Табиғат', holyPlaces: 'Киелі орындар', canyons: 'Шатқалдар', beaches: 'Жағажайлар', history: 'Тарих', nearbyRoutes: 'Жақын маршруттар', booking: 'Брондау', allServices: 'Барлық қызметтер', stay: 'Түнеу', tours: 'Джип-туры / Такси', food: 'Тағам', guide: 'Гид', book: 'Брондау', available: 'Бос орын', bookings: 'Менің өтінімдерім', noBookings: 'Турлар, қонақүйлер және қызметтер туралы өтінімдеріңіз осы жерде көрінеді.', mapLead: 'Қазақстан аймақтарын зерттеңіз', locate: 'Мен қайдамын', locating: 'Орналасқан жер анықталуда...', coordinates: 'Координаталарыңыз', openMap: 'Google Maps-та ашу', mapHint: 'Аймақты таңдаңыз немесе браузерге орналасқан жерді анықтауға рұқсат беріңіз.', phraseLead: 'Саяхатта сенімді сөйлеңіз', phraseText: 'Орыс, қазақ және ағылшын тілдеріндегі пайдалы сөздер.', searchPhrase: 'Фразаны іздеу', transcription: 'Дыбысталуы', tipsLead: 'Сапарды жеңілдететін білім', lawsLead: 'Қазақстан қонақтарына маңызды ақпарат', emergency: 'Шұғыл қызметтер', rescue: 'Құтқару қызметі', police: 'Полиция', ambulance: 'Жедел жәрдем', profileLead: 'Саяхатшыңыз', guest: 'Salem KZ қонағы', notifications: 'Хабарламалар', documents: 'Құжаттар', documentStatus: 'Құжаттарды тексеру', pending: 'Тексерілуде', approved: 'Мақұлданды', rejected: 'Қабылданбады', passport: 'Паспорт', driverLicense: 'Жүргізуші куәлігі', uploadDocument: 'Құжатты жүктеу', viewDocument: 'Құжатты ашу', noDocuments: 'Құжаттар әлі жүктелмеген', documentReason: 'Қабылдамау себебі', noNotifications: 'Әзірге хабарлама жоқ', latestNotifications: 'Соңғы хабарламалар', documentUploadHint: '7 МБ дейінгі сурет', settings: 'Баптаулар', language: 'Қолданба тілі', addPhoto: 'Фото қосу', login: 'Аккаунтқа кіру', signOut: 'Шығу', privacy: 'Деректер Salem KZ профиліңізде сақталады.', noData: 'Таңдалған аймақ бойынша әзірге дерек жоқ.', back: 'Артқа', close: 'Жабу', today: 'Бүгін', online: 'Онлайн', saved: 'Сақталды', use: 'Пайдалану', readMore: 'Толығырақ оқу', '20regions': '20 аймақ', '24/7': '24/7 қолдау', '1click': '1 басумен брондау',
  },
  en: {
    home: 'Home', places: 'Places to visit', services: 'Services and booking', map: 'Region map', phrasebook: 'Phrasebook', tips: 'Tips and encyclopedia', laws: 'Laws and rights', profile: 'Profile', signInTitle: 'Sign in to Salem KZ', createAccountTitle: 'Create an account', email: 'Email', password: 'Password', createAccountAction: 'Create account', switchToCreate: 'No account? Create one', switchToLogin: 'Already have an account? Sign in', welcome: 'Welcome', homeLead: 'Discover Kazakhstan your way', homeText: 'Route ideas, local services, and important traveler information in one digital guide.', chooseRegion: 'Your region', sos: 'Emergency help', sosText: 'Coordinates and emergency calls', guideMenu: 'Guide menu', quickPlaces: 'Places to visit', quickPlacesText: 'Nature, history, and routes nearby', quickPhrase: 'Phrasebook', quickPhraseText: 'Kazakh phrases with transcription', quickLaws: 'Laws and rights', quickLawsText: 'Rules for international guests', quickMap: 'Region map', quickMapText: 'Find a route and your location', tipsShort: 'Prepare for your journey', tipsText: 'Tips about nature, cuisine, traditions, and safety.', servicesShort: 'Book directly', servicesText: 'Lodging, jeep tours, taxis, guides, and restaurants.', open: 'Open', recommended: 'Recommended', allPlaces: 'All places', search: 'Search by name or address', details: 'Details', route: 'My route', routeText: 'Saved places', all: 'All', nature: 'Nature', holyPlaces: 'Sacred places', canyons: 'Canyons', beaches: 'Beaches', history: 'History', nearbyRoutes: 'Nearby routes', booking: 'Booking', allServices: 'All services', stay: 'Lodging', tours: 'Jeep tours / Taxi', food: 'Food', guide: 'Guide', book: 'Book', available: 'Available', bookings: 'My requests', noBookings: 'Your requests for tours, hotels, and services will appear here.', mapLead: 'Explore Kazakhstan regions', locate: 'Where am I', locating: 'Finding your location...', coordinates: 'Your coordinates', openMap: 'Open in Google Maps', mapHint: 'Choose a region or allow the browser to detect your location.', phraseLead: 'Speak with confidence on your trip', phraseText: 'Useful phrases in Russian, Kazakh, and English.', searchPhrase: 'Search a phrase', transcription: 'Transcription', tipsLead: 'Knowledge that makes travel easier', lawsLead: 'Important information for Kazakhstan guests', emergency: 'Emergency services', rescue: 'Rescue service', police: 'Police', ambulance: 'Ambulance', profileLead: 'Your traveler profile', guest: 'Salem KZ guest', notifications: 'Notifications', documents: 'Documents', documentStatus: 'Document review', pending: 'Under review', approved: 'Approved', rejected: 'Rejected', passport: 'Passport', driverLicense: 'Driver license', uploadDocument: 'Upload document', viewDocument: 'Open document', noDocuments: 'No documents uploaded yet', documentReason: 'Rejection reason', noNotifications: 'No notifications yet', latestNotifications: 'Latest notifications', documentUploadHint: 'Image up to 7 MB', settings: 'Settings', language: 'App language', addPhoto: 'Add photo', login: 'Sign in', signOut: 'Sign out', privacy: 'Your data is stored in your Salem KZ profile.', noData: 'There is no data for this region yet.', back: 'Back', close: 'Close', today: 'Today', online: 'Online', saved: 'Saved', use: 'Use', readMore: 'Read more', '20regions': '20 regions', '24/7': '24/7 support', '1click': 'One-tap booking',
  },
} as const;

type CopyKey = keyof typeof copy.ru;
const t = (language: Language, key: CopyKey) => copy[language][key] ?? copy.ru[key];

type Place = { id: string; title: string; region: string; category: CategoryId; description: string; address: string; duration: string; season: string; image?: string; };
type Service = { id: string; title: string; category: 'stay' | 'tours' | 'food' | 'guide'; description: string; region: string; address: string; price: string; priceUnit: string; availableSpots: number; image?: string; };
type Booking = Service & { bookingId: string; status: string };
type DocumentStatus = 'none' | 'pending' | 'approved' | 'rejected';
type DocumentReview = { status: DocumentStatus; reason: string; uploadedAt: string };
type NotificationItem = { id: string; title: string; message: string; type: string; createdAt: string; isRead: boolean };

const samplePlaces: Place[] = [
  { id: 'bozzhyra', title: 'Бозжыра', region: 'Мангистауская область', category: 'canyons', description: 'Белые скалы и бескрайняя степь, один из самых узнаваемых пейзажей Казахстана.', address: 'Каракиянский район, плато Бозжыра', duration: '1 день', season: 'Весна — осень' },
  { id: 'tuzbair', title: 'Тузбаир', region: 'Мангистауская область', category: 'nature', description: 'Солончак, отражающий небо после дождя, и тихие закаты вдали от города.', address: 'Мангистауский район', duration: '3–4 часа', season: 'Круглый год' },
  { id: 'sherkala', title: 'Гора Шеркала', region: 'Мангистауская область', category: 'history', description: 'Священная гора необычной формы с маршрутами для прогулки и красивыми видами.', address: 'Шетпе, Мангистауская область', duration: '2–3 часа', season: 'Весна — осень' },
  { id: 'kolsai', title: 'Кольсайские озёра', region: 'Алматинская область', category: 'nature', description: 'Горные озёра, хвойные леса и маршруты для неспешного трекинга.', address: 'Кегенский район', duration: '1–2 дня', season: 'Май — октябрь' },
  { id: 'beket-ata', title: 'Бекет-Ата', region: 'Мангистауская область', category: 'holyPlaces', description: 'Подземная мечеть и важное духовное место на старинном паломническом маршруте.', address: 'Каракиянский район', duration: 'Полдня', season: 'Круглый год' },
  { id: 'charyn', title: 'Чарынский каньон', region: 'Алматинская область', category: 'nearbyRoutes', description: 'Маршрут среди красных каньонов с удобными обзорными точками.', address: 'Уйгурский район', duration: '1 день', season: 'Круглый год' },
];

const sampleServices: Service[] = [
  { id: 'yurt-camp', title: 'Yurt Camp Bozzhyra', category: 'stay', description: 'Уютные юрты рядом с маршрутом по плато Бозжыра.', region: 'Мангистауская область', address: 'Каракиянский район', price: '25 000', priceUnit: '₸ / ночь', availableSpots: 8 },
  { id: 'jeep-mangystau', title: 'Mangystau 4x4 Tour', category: 'tours', description: 'Джип-тур по Бозжыре, Тузбаиру и подземным мечетям с местным водителем.', region: 'Мангистауская область', address: 'Актау', price: '80 000', priceUnit: '₸ / группа', availableSpots: 4 },
  { id: 'nomad-kitchen', title: 'Nomad Kitchen', category: 'food', description: 'Национальная кухня и домашние блюда для гостей Актау.', region: 'Мангистауская область', address: 'Актау, 14-й микрорайон', price: '4 500', priceUnit: '₸ / блюдо', availableSpots: 20 },
  { id: 'almaty-guide', title: 'Алматы с местным гидом', category: 'guide', description: 'Прогулка по городу и поездка в горы с русскоязычным гидом.', region: 'г. Алматы', address: 'Алматы', price: '30 000', priceUnit: '₸ / экскурсия', availableSpots: 3 },
];

const phrases = [
  { id: 'hello', category: 'basics', ru: 'Здравствуйте', kk: 'Сәлеметсіз бе', en: 'Hello', tr: 'Сәлеметсіз бе' },
  { id: 'thanks', category: 'basics', ru: 'Спасибо', kk: 'Рақмет', en: 'Thank you', tr: 'Рақмет' },
  { id: 'price', category: 'food', ru: 'Сколько это стоит?', kk: 'Мынау қанша тұрады?', en: 'How much does this cost?', tr: 'Мынау қанша тұрады?' },
  { id: 'bill', category: 'food', ru: 'Счёт, пожалуйста', kk: 'Есепшотты әкеліңізші', en: 'The bill, please', tr: 'Есепшотты әкеліңізші' },
  { id: 'airport', category: 'transport', ru: 'Где находится аэропорт?', kk: 'Әуежай қайда орналасқан?', en: 'Where is the airport?', tr: 'Әуежай қайда орналасқан?' },
  { id: 'help', category: 'emergency', ru: 'Мне нужна помощь', kk: 'Маған көмек керек', en: 'I need help', tr: 'Маған көмек керек' },
];

const tips = [
  { category: 'Поездка', title: 'Что взять в поездку по степи', text: 'Вода, запас топлива, офлайн-карта, солнцезащита и тёплая одежда для вечера обязательны даже в коротком маршруте.' },
  { category: 'Духовные места', title: 'Правила посещения святых мест', text: 'Одежда должна быть закрытой, а фотографии внутри некоторых мест лучше делать только с разрешения.' },
  { category: 'Природа', title: 'Как бережно путешествовать', text: 'Не оставляйте мусор, не съезжайте с маршрута без необходимости и заранее сообщайте близким план поездки.' },
  { category: 'Кухня', title: 'Что попробовать в Казахстане', text: 'Начните с бешбармака, баурсаков, кумыса и местных сезонных продуктов.' },
];

const laws = [
  { title: 'Регистрация иностранного гражданина', text: 'Порядок регистрации зависит от гражданства и срока пребывания. Уточняйте актуальные требования перед поездкой.' },
  { title: 'Визовый режим', text: 'Проверьте правила въезда для граждан вашей страны на официальных ресурсах перед покупкой билетов.' },
  { title: 'Таможенная декларация', text: 'Для отдельных видов товаров и денежных средств могут потребоваться декларирование и подтверждающие документы.' },
];

const categoryLabels: Record<CategoryId, CopyKey> = { all: 'all', nature: 'nature', holyPlaces: 'holyPlaces', canyons: 'canyons', beaches: 'beaches', history: 'history', nearbyRoutes: 'nearbyRoutes' };

const heroImages = [
  '/start-bg.png',
  'https://images.unsplash.com/photo-1539650116574-75c0c6d73f6e?auto=format&fit=crop&w=2000&q=88',
  'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=2000&q=88',
  'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2000&q=88',
  'https://images.unsplash.com/photo-1464278533981-50106e6176b1?auto=format&fit=crop&w=2000&q=88',
];

function categoryIcon(category: CategoryId) {
  const props = { size: 19, strokeWidth: 2.2 };
  if (category === 'nature') return <Leaf {...props} />;
  if (category === 'holyPlaces') return <Landmark {...props} />;
  if (category === 'canyons') return <Mountain {...props} />;
  if (category === 'beaches') return <Waves {...props} />;
  if (category === 'history') return <BookOpen {...props} />;
  if (category === 'nearbyRoutes') return <RouteIcon {...props} />;
  return <Sparkles {...props} />;
}

function RouteIcon(props: { size?: number; strokeWidth?: number }) {
  return <Navigation {...props} />;
}

function App() {
  const [view, setView] = useState<View>('home');
  const [language, setLanguage] = useState<Language>(() => (localStorage.getItem('salem-web-language') as Language) || 'ru');
  const [selectedRegion, setSelectedRegion] = useState(() => localStorage.getItem('salem-web-region') || REGIONS[0]);
  const [places, setPlaces] = useState(samplePlaces);
  const [services, setServices] = useState(sampleServices);
  const [favorites, setFavorites] = useState<string[]>(() => JSON.parse(localStorage.getItem('salem-web-favorites') || '[]'));
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(() => localStorage.getItem('salem-web-profile-photo'));
  const [menuOpen, setMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profileName, setProfileName] = useState('');
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [documentReview, setDocumentReview] = useState<DocumentReview>({ status: 'none', reason: '', uploadedAt: '' });
  const [documentUrls, setDocumentUrls] = useState<{ passportUrl: string; driverLicenseUrl: string }>({ passportUrl: '', driverLicenseUrl: '' });
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => { localStorage.setItem('salem-web-language', language); }, [language]);
  useEffect(() => { localStorage.setItem('salem-web-region', selectedRegion); }, [selectedRegion]);
  useEffect(() => { localStorage.setItem('salem-web-favorites', JSON.stringify(favorites)); }, [favorites]);
  useEffect(() => onAuthStateChanged(auth, setCurrentUser), []);

  useEffect(() => {
    if (!currentUser) {
      setProfileName('');
      return;
    }
    getDoc(doc(db, 'users', currentUser.uid)).then((snapshot) => {
      const data = snapshot.data() as Record<string, unknown> | undefined;
      setProfileName(String(data?.firstName || currentUser.email?.split('@')[0] || 'Гость'));
      setProfilePhoto(String(data?.profilePhotoUrl || '') || null);
      setDocumentReview({
        status: (String(data?.documentStatus || 'none') as DocumentStatus),
        reason: String(data?.documentRejectReason || ''),
        uploadedAt: String(data?.documentUploadedAt || ''),
      });
      setDocumentUrls({ passportUrl: String(data?.passportUrl || ''), driverLicenseUrl: String(data?.driverLicenseUrl || '') });
    }).catch(() => setProfileName(currentUser.email?.split('@')[0] || 'Гость'));
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) {
      setNotifications([]);
      return;
    }
    const notificationsQuery = query(collection(db, 'notifications'), where('userId', '==', currentUser.uid));
    return onSnapshot(notificationsQuery, (snapshot) => {
      const items = snapshot.docs.map((item) => {
        const data = item.data() as Record<string, unknown>;
        const createdAt = data.createdAt as { toDate?: () => Date; seconds?: number } | string | undefined;
        const date = typeof createdAt === 'string'
          ? createdAt
          : createdAt?.toDate?.()?.toISOString() || (createdAt?.seconds ? new Date(createdAt.seconds * 1000).toISOString() : '');
        return { id: item.id, title: String(data.title || 'Salem KZ'), message: String(data.message || ''), type: String(data.type || 'info'), createdAt: date, isRead: Boolean(data.isRead) };
      }).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
      setNotifications(items);
    }, () => setNotifications([]));
  }, [currentUser]);

  useEffect(() => {
    let active = true;
    if (!currentUser) return () => { active = false; };
    getDocs(query(collection(db, 'places'), where('region', '==', selectedRegion)))
      .then((snapshot) => {
        if (!active || snapshot.empty) return;
        setPlaces(snapshot.docs.map((item) => {
          const data = item.data() as Record<string, unknown>;
          const images = Array.isArray(data.images) ? data.images : [];
          return { id: item.id, title: String(data.title || 'Интересное место'), region: String(data.region || selectedRegion), category: String(data.category || 'nature') as CategoryId, description: String(data.shortDesc || data.description || 'Откройте это место вместе с Salem KZ.'), address: String(data.address || selectedRegion), duration: String(data.duration || '—'), season: String(data.season || 'Круглый год'), image: String(images[0] || data.imageUrl || '') };
        }));
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [selectedRegion, currentUser]);

  useEffect(() => {
    let active = true;
    if (!currentUser) return () => { active = false; };
    getDocs(query(collection(db, 'services'), where('region', '==', selectedRegion)))
      .then((snapshot) => {
        if (!active || snapshot.empty) return;
        setServices(snapshot.docs.map((item) => {
          const data = item.data() as Record<string, unknown>;
          return { id: item.id, title: String(data.title || 'Сервис Salem KZ'), category: String(data.category || 'guide') as Service['category'], description: String(data.description || 'Сервис для путешественников.'), region: String(data.region || selectedRegion), address: String(data.address || selectedRegion), price: String(data.price || '—'), priceUnit: String(data.priceUnit || '₸'), availableSpots: Number(data.availableSpots ?? data.capacity ?? 0), image: String(data.imageUrl || '') };
        }));
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [selectedRegion, currentUser]);

  useEffect(() => {
    let active = true;
    if (!currentUser) {
      setBookings([]);
      return () => { active = false; };
    }
    getDocs(query(collection(db, 'bookings'), where('userId', '==', currentUser.uid)))
      .then((snapshot) => {
        if (!active) return;
        setBookings(snapshot.docs.map((item) => {
          const data = item.data() as Record<string, unknown>;
          return {
            bookingId: item.id,
            id: String(data.serviceId || item.id),
            title: String(data.serviceTitle || 'Заявка Salem KZ'),
            category: String(data.serviceCategory || 'guide') as Service['category'],
            description: '',
            region: String(data.region || selectedRegion),
            address: String(data.address || selectedRegion),
            price: String(data.price || '—'),
            priceUnit: String(data.priceUnit || ''),
            availableSpots: 0,
            status: String(data.status || 'new'),
          };
        }));
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [currentUser, selectedRegion]);

  const go = (nextView: View) => { setView(nextView); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const toggleFavorite = (id: string) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const selectRegion = (region: string) => { setSelectedRegion(region); };
  const addBooking = async (service: Service) => {
    if (!currentUser) {
      setAuthMode('login');
      setAuthOpen(true);
      return;
    }
    if (bookings.some((item) => item.id === service.id)) return;
    try {
      const reference = await addDoc(collection(db, 'bookings'), {
        userId: currentUser.uid,
        userEmail: currentUser.email || '',
        serviceId: service.id,
        serviceTitle: service.title,
        serviceCategory: service.category,
        region: service.region,
        status: 'new',
        price: service.price,
        priceUnit: service.priceUnit,
        vendorPhone: '',
        address: service.address,
        coords: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        comment: '',
      });
      setBookings((current) => [...current, { ...service, bookingId: reference.id, status: 'new' }]);
    } catch {
      setAuthMode('login');
      setAuthOpen(true);
    }
  };
  const handlePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!currentUser) {
      setAuthMode('login');
      setAuthOpen(true);
      return;
    }
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      window.alert('Выберите изображение размером до 5 МБ.');
      return;
    }
    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const storagePath = `avatars/${currentUser.uid}/profile-${Date.now()}.${extension}`;
    const storageReference = ref(storage, storagePath);
    uploadBytes(storageReference, file, { contentType: file.type })
      .then(() => getDownloadURL(storageReference))
      .then(async (photoUrl) => {
        await updateDoc(doc(db, 'users', currentUser.uid), { profilePhotoUrl: photoUrl, profilePhotoPath: storagePath, profilePhotoUpdatedAt: new Date().toISOString() });
        setProfilePhoto(photoUrl);
        localStorage.setItem('salem-web-profile-photo', photoUrl);
      })
      .catch(() => window.alert('Не удалось загрузить фотографию. Проверьте вход и подключение к интернету.'));
  };
  const uploadDocument = (type: 'passport' | 'license', event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!currentUser) {
      setAuthMode('login');
      setAuthOpen(true);
      return;
    }
    if (!file.type.startsWith('image/') || file.size > 7 * 1024 * 1024) {
      window.alert('Выберите изображение размером до 7 МБ.');
      return;
    }
    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const storagePath = `documents/${currentUser.uid}/${type}-${Date.now()}.${extension}`;
    const storageReference = ref(storage, storagePath);
    uploadBytes(storageReference, file, { contentType: file.type })
      .then(() => getDownloadURL(storageReference))
      .then(async (documentUrl) => {
        const fields = type === 'passport'
          ? { passportUrl: documentUrl, passportPath: storagePath, passportFileName: file.name }
          : { driverLicenseUrl: documentUrl, driverLicensePath: storagePath, driverLicenseFileName: file.name };
        await updateDoc(doc(db, 'users', currentUser.uid), { ...fields, documentStatus: 'pending', documentRejectReason: '', documentUploadedAt: new Date().toISOString() });
        setDocumentUrls((current) => type === 'passport' ? { ...current, passportUrl: documentUrl } : { ...current, driverLicenseUrl: documentUrl });
        setDocumentReview({ status: 'pending', reason: '', uploadedAt: new Date().toISOString() });
      })
      .catch(() => window.alert('Не удалось загрузить документ. Проверьте вход и подключение к интернету.'));
  };

  return (
    <div className="appShell">
      <header className="topbar">
        <button className="brand" onClick={() => go('home')} aria-label="Salem KZ">
          <span className="brandMark"><img src="/icon.png" alt="" /></span>
          <span><strong>Salem KZ</strong><small>Цифровой путеводитель</small></span>
        </button>
        <nav className="desktopNav" aria-label="Основная навигация">
          <NavButton active={view === 'home'} onClick={() => go('home')} icon={<Home />} label={t(language, 'home')} />
          <NavButton active={view === 'places'} onClick={() => go('places')} icon={<Compass />} label={t(language, 'places')} />
          <NavButton active={view === 'services'} onClick={() => go('services')} icon={<Store />} label={t(language, 'services')} />
          <NavButton active={view === 'map'} onClick={() => go('map')} icon={<Map />} label={t(language, 'map')} />
        </nav>
        <div className="topActions">
          <label className="languageSelect"><Languages size={17} /><select value={language} onChange={(event) => setLanguage(event.target.value as Language)} aria-label={t(language, 'language')}><option value="ru">RU</option><option value="kk">KZ</option><option value="en">EN</option></select><ChevronDown size={14} /></label>
          <button className="profileShortcut" onClick={() => go('profile')} aria-label={t(language, 'profile')}><UserRound size={19} /></button>
          <button className="mobileMenuButton" onClick={() => setMenuOpen((current) => !current)} aria-label="Меню">{menuOpen ? <X /> : <Menu />}</button>
        </div>
      </header>

      {menuOpen && <div className="mobileMenu"><NavButton active={view === 'phrasebook'} onClick={() => go('phrasebook')} icon={<MessageCircle />} label={t(language, 'phrasebook')} /><NavButton active={view === 'tips'} onClick={() => go('tips')} icon={<BookOpen />} label={t(language, 'tips')} /><NavButton active={view === 'laws'} onClick={() => go('laws')} icon={<FileText />} label={t(language, 'laws')} /></div>}

      <div className="appLayout">
        <aside className="sideRail">
          <div className="sideRegion"><span><MapPin size={14} /> {t(language, 'chooseRegion')}</span><select value={selectedRegion} onChange={(event) => selectRegion(event.target.value)}>{REGIONS.map((region) => <option key={region}>{region}</option>)}</select></div>
          <p className="railLabel">ПУТЕВОДИТЕЛЬ</p>
          <NavButton active={view === 'home'} onClick={() => go('home')} icon={<Home />} label={t(language, 'home')} />
          <NavButton active={view === 'places'} onClick={() => go('places')} icon={<Compass />} label={t(language, 'places')} />
          <NavButton active={view === 'services'} onClick={() => go('services')} icon={<Store />} label={t(language, 'services')} />
          <NavButton active={view === 'map'} onClick={() => go('map')} icon={<MapPinned />} label={t(language, 'map')} />
          <NavButton active={view === 'phrasebook'} onClick={() => go('phrasebook')} icon={<MessageCircle />} label={t(language, 'phrasebook')} />
          <NavButton active={view === 'tips'} onClick={() => go('tips')} icon={<BookOpen />} label={t(language, 'tips')} />
          <NavButton active={view === 'laws'} onClick={() => go('laws')} icon={<FileText />} label={t(language, 'laws')} />
          <div className="railBottom"><NavButton active={view === 'profile'} onClick={() => go('profile')} icon={<UserRound />} label={t(language, 'profile')} /><span className="railVersion">Salem KZ web 1.0</span></div>
        </aside>
        <main className="contentArea">
          {view === 'home' && <HomeView language={language} selectedRegion={selectedRegion} onRegion={selectRegion} onNavigate={go} />}
          {view === 'places' && <PlacesView language={language} selectedRegion={selectedRegion} places={places} favorites={favorites} onFavorite={toggleFavorite} onNavigate={go} />}
          {view === 'services' && <ServicesView language={language} selectedRegion={selectedRegion} services={services} bookings={bookings} onBook={addBooking} />}
          {view === 'map' && <MapView language={language} selectedRegion={selectedRegion} places={places} />}
          {view === 'phrasebook' && <PhrasebookView language={language} />}
          {view === 'tips' && <TipsView language={language} />}
          {view === 'laws' && <LawsView language={language} />}
          {view === 'profile' && <ProfileView language={language} profilePhoto={profilePhoto} onPhoto={handlePhoto} favorites={favorites.length} bookings={bookings.length} notifications={notifications} documentReview={documentReview} documentUrls={documentUrls} onDocumentUpload={uploadDocument} userEmail={currentUser?.email} profileName={profileName} signedIn={Boolean(currentUser)} onLogin={() => { setAuthMode('login'); setAuthOpen(true); }} onSignOut={() => signOut(auth)} />}
        </main>
      </div>
      {authOpen && <AuthModal language={language} mode={authMode} onModeChange={setAuthMode} onClose={() => setAuthOpen(false)} />}
      <nav className="bottomNav">
        <BottomButton active={view === 'home'} onClick={() => go('home')} icon={<Home />} label={t(language, 'home')} />
        <BottomButton active={view === 'places'} onClick={() => go('places')} icon={<Compass />} label={t(language, 'places')} />
        <BottomButton active={view === 'services'} onClick={() => go('services')} icon={<Store />} label={t(language, 'services')} />
        <BottomButton active={view === 'map'} onClick={() => go('map')} icon={<Map />} label={t(language, 'map')} />
        <BottomButton active={view === 'profile'} onClick={() => go('profile')} icon={<UserRound />} label={t(language, 'profile')} />
      </nav>
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: ReactNode; label: string }) { return <button className={`navButton ${active ? 'active' : ''}`} onClick={onClick}>{icon}<span>{label}</span></button>; }
function BottomButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: ReactNode; label: string }) { return <button className={`bottomButton ${active ? 'active' : ''}`} onClick={onClick}>{icon}<span>{label}</span></button>; }

function PageHeader({ eyebrow, title, text, action }: { eyebrow?: string; title: string; text?: string; action?: ReactNode }) { return <div className="pageHeader"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{text && <p>{text}</p>}</div>{action}</div>; }
function SectionHeading({ title, action }: { title: string; action?: ReactNode }) { return <div className="sectionHeading"><h2>{title}</h2>{action}</div>; }

function HomeView({ language, selectedRegion, onRegion, onNavigate }: { language: Language; selectedRegion: string; onRegion: (value: string) => void; onNavigate: (view: View) => void }) {
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setActiveImage((current) => (current + 1) % heroImages.length), 6500);
    return () => window.clearInterval(timer);
  }, []);

  return <div className="homeView">
    <section className="welcomeHero"><div key={activeImage} className="heroPhoto" style={{ backgroundImage: `url(${heroImages[activeImage]})` }} /><div className="heroCopy"><span className="eyebrow light">SALEM KZ · {selectedRegion}</span><h1>{t(language, 'homeLead')}</h1><p>{t(language, 'homeText')}</p><div className="heroStats"><span><strong>20</strong>{t(language, '20regions')}</span><span><strong>24/7</strong>{t(language, '24/7')}</span><span><strong>1</strong>{t(language, '1click')}</span></div></div><div className="heroRegionCard"><MapPinned size={20} /><small>{t(language, 'chooseRegion')}</small><select value={selectedRegion} onChange={(event) => onRegion(event.target.value)}>{REGIONS.map((region) => <option key={region}>{region}</option>)}</select><span>Найдите лучшие места и услуги рядом</span></div><div className="heroPhotoControls" aria-label="Выбор пейзажа">{heroImages.map((image, index) => <button key={image} className={activeImage === index ? 'active' : ''} onClick={() => setActiveImage(index)} aria-label={`Пейзаж ${index + 1}`} />)}</div></section>
    <button className="sosBanner" onClick={() => onNavigate('laws')}><span className="sosIcon"><ShieldAlert /></span><span><strong>{t(language, 'sos')}</strong><small>{t(language, 'sosText')}</small></span><ChevronRight /></button>
    <SectionHeading title={t(language, 'guideMenu')} />
    <div className="quickGrid">
      <QuickCard icon={<Compass />} title={t(language, 'quickPlaces')} text={t(language, 'quickPlacesText')} tone="gold" onClick={() => onNavigate('places')} />
      <QuickCard icon={<MessageCircle />} title={t(language, 'quickPhrase')} text={t(language, 'quickPhraseText')} tone="coral" onClick={() => onNavigate('phrasebook')} />
      <QuickCard icon={<FileText />} title={t(language, 'quickLaws')} text={t(language, 'quickLawsText')} tone="blue" onClick={() => onNavigate('laws')} />
      <QuickCard icon={<Map />} title={t(language, 'quickMap')} text={t(language, 'quickMapText')} tone="mint" onClick={() => onNavigate('map')} />
    </div>
    <div className="homeWideGrid"><FeatureCard icon={<BookOpen />} title={t(language, 'tipsShort')} text={t(language, 'tipsText')} button={t(language, 'open')} onClick={() => onNavigate('tips')} tone="sand" /><FeatureCard icon={<Store />} title={t(language, 'servicesShort')} text={t(language, 'servicesText')} button={t(language, 'open')} onClick={() => onNavigate('services')} tone="teal" /></div>
  </div>;
}

function QuickCard({ icon, title, text, tone, onClick }: { icon: ReactNode; title: string; text: string; tone: string; onClick: () => void }) { return <button className={`quickCard ${tone}`} onClick={onClick}><span className="quickIcon">{icon}</span><strong>{title}</strong><small>{text}</small><ArrowUpRight size={18} /></button>; }
function FeatureCard({ icon, title, text, button, tone, onClick }: { icon: ReactNode; title: string; text: string; button: string; tone: string; onClick: () => void }) { return <article className={`featureCard ${tone}`}><span className="featureIcon">{icon}</span><div><h3>{title}</h3><p>{text}</p><button onClick={onClick}>{button} <ArrowUpRight size={16} /></button></div></article>; }

function PlacesView({ language, selectedRegion, places, favorites, onFavorite, onNavigate }: { language: Language; selectedRegion: string; places: Place[]; favorites: string[]; onFavorite: (id: string) => void; onNavigate: (view: View) => void }) {
  const [category, setCategory] = useState<CategoryId>('all');
  const [search, setSearch] = useState('');
  const [showRoute, setShowRoute] = useState(false);
  const visiblePlaces = places.filter((place) => (showRoute ? favorites.includes(place.id) : true)).filter((place) => category === 'all' || place.category === category).filter((place) => `${place.title} ${place.address} ${place.description}`.toLowerCase().includes(search.toLowerCase()));
  const featured = visiblePlaces[0];
  return <div className="pageView"><PageHeader eyebrow={selectedRegion} title={t(language, 'places')} text="Откройте места, которые превращают поездку в настоящее путешествие." action={<button className="softAction" onClick={() => onNavigate('map')}><MapPinned size={17} /> {t(language, 'openMap')}</button>} />
    <div className="filterToolbar"><label className="searchBox"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t(language, 'search')} /></label><button className={`routeButton ${showRoute ? 'active' : ''}`} onClick={() => setShowRoute((value) => !value)}><Heart size={17} /> {t(language, 'route')} <b>{favorites.length}</b></button></div>
    <div className="categoryChips">{(Object.keys(categoryLabels) as CategoryId[]).map((item) => <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{categoryIcon(item)} {t(language, categoryLabels[item])}</button>)}</div>
    {featured && <section className="featuredPlace" style={{ backgroundImage: `url(${featured.image || '/start-bg.png'})` }}><div><span className="placeBadge">{t(language, categoryLabels[featured.category])}</span><h2>{featured.title}</h2><p>{featured.description}</p><button className="lightAction" onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(featured.address)}`, '_blank')}>{t(language, 'openMap')} <ExternalLink size={15} /></button></div></section>}
    <SectionHeading title={showRoute ? t(language, 'route') : t(language, 'allPlaces')} action={<span className="countBadge">{visiblePlaces.length}</span>} />
    {visiblePlaces.length ? <div className="placeGrid">{visiblePlaces.map((place) => <PlaceCard key={place.id} place={place} favorite={favorites.includes(place.id)} onFavorite={() => onFavorite(place.id)} onOpenMap={() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.address)}`, '_blank')} language={language} />)}</div> : <EmptyState text={t(language, 'noData')} />}
  </div>;
}

function PlaceCard({ place, favorite, onFavorite, onOpenMap, language }: { place: Place; favorite: boolean; onFavorite: () => void; onOpenMap: () => void; language: Language }) { return <article className="placeCard"><div className="placeImage" style={{ backgroundImage: `url(${place.image || '/start-bg.png'})` }}><span>{t(language, categoryLabels[place.category])}</span><button className={`heartButton ${favorite ? 'active' : ''}`} onClick={onFavorite} aria-label={t(language, 'route')}><Heart size={18} fill={favorite ? 'currentColor' : 'none'} /></button></div><div className="placeBody"><h3>{place.title}</h3><p>{place.description}</p><div className="placeMeta"><span><MapPin size={14} /> {place.address}</span><span><Clock3 size={14} /> {place.duration}</span></div><button className="cardLink" onClick={onOpenMap}>{t(language, 'details')} <ArrowUpRight size={15} /></button></div></article>; }

function ServicesView({ language, selectedRegion, services, bookings, onBook }: { language: Language; selectedRegion: string; services: Service[]; bookings: Service[]; onBook: (service: Service) => void }) {
  const [category, setCategory] = useState<Service['category'] | 'all'>('all');
  const visible = services.filter((service) => service.region === selectedRegion || selectedRegion === 'Мангистауская область' && service.region === 'Мангистауская область').filter((service) => category === 'all' || service.category === category);
  const categoryItems: Array<{ id: Service['category'] | 'all'; label: CopyKey; icon: ReactNode }> = [{ id: 'all', label: 'allServices', icon: <Sparkles size={16} /> }, { id: 'stay', label: 'stay', icon: <BedDouble size={16} /> }, { id: 'tours', label: 'tours', icon: <CarFront size={16} /> }, { id: 'food', label: 'food', icon: <Utensils size={16} /> }, { id: 'guide', label: 'guide', icon: <MapPinned size={16} /> }];
  return <div className="pageView"><PageHeader eyebrow={selectedRegion} title={t(language, 'services')} text="Найдите проверенные сервисы и отправьте заявку напрямую поставщику." /><div className="categoryChips serviceChips">{categoryItems.map((item) => <button key={item.id} className={category === item.id ? 'active' : ''} onClick={() => setCategory(item.id)}>{item.icon} {t(language, item.label)}</button>)}</div>
    <section className="bookingPanel"><div><span className="eyebrow">{t(language, 'bookings')}</span><h2>{bookings.length ? `${bookings.length} ${t(language, 'saved').toLowerCase()}` : t(language, 'noBookings')}</h2></div><CalendarDays size={34} /></section>
    {bookings.length > 0 && <div className="bookingList">{bookings.map((booking) => <div className="bookingRow" key={booking.id}><span className="bookingCheck"><Check size={16} /></span><div><strong>{booking.title}</strong><small>{selectedRegion} · {t(language, 'pending')}</small></div><span className="statusPill">{t(language, 'saved')}</span></div>)}</div>}
    <SectionHeading title={t(language, 'allServices')} action={<span className="countBadge">{visible.length}</span>} />
    {visible.length ? <div className="serviceGrid">{visible.map((service) => <ServiceCard key={service.id} service={service} language={language} booked={bookings.some((item) => item.id === service.id)} onBook={() => onBook(service)} />)}</div> : <EmptyState text={t(language, 'noData')} />}
  </div>;
}

function ServiceCard({ service, language, booked, onBook }: { service: Service; language: Language; booked: boolean; onBook: () => void }) { const Icon = service.category === 'stay' ? BedDouble : service.category === 'tours' ? CarFront : service.category === 'food' ? Utensils : MapPinned; return <article className="serviceCard"><div className="serviceImage" style={{ backgroundImage: `url(${service.image || '/start-bg.png'})` }}><span className="serviceIcon"><Icon size={21} /></span><span className="availability">{service.availableSpots > 0 ? `${t(language, 'available')}: ${service.availableSpots}` : t(language, 'noData')}</span></div><div className="serviceBody"><div className="serviceTitleRow"><h3>{service.title}</h3><strong>{service.price} <small>{service.priceUnit}</small></strong></div><p>{service.description}</p><span className="serviceMeta"><MapPin size={14} /> {service.address}</span><button className={`bookButton ${booked ? 'booked' : ''}`} onClick={onBook}>{booked ? <><Check size={16} /> {t(language, 'saved')}</> : <>{t(language, 'book')} <ArrowUpRight size={16} /></>}</button></div></article>; }

function MapView({ language, selectedRegion, places }: { language: Language; selectedRegion: string; places: Place[] }) {
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const regionPlaces = places.filter((place) => place.region === selectedRegion || selectedRegion === 'Мангистауская область');
  const locate = () => { if (!navigator.geolocation) return; setLocating(true); navigator.geolocation.getCurrentPosition((position) => { setCoords({ latitude: position.coords.latitude, longitude: position.coords.longitude }); setLocating(false); }, () => setLocating(false), { enableHighAccuracy: true, timeout: 10000 }); };
  return <div className="pageView"><PageHeader eyebrow="GPS · SALEM KZ" title={t(language, 'mapLead')} text={t(language, 'mapHint')} action={<button className="primaryAction" onClick={locate}><LocateFixed size={17} /> {locating ? t(language, 'locating') : t(language, 'locate')}</button>} /><div className="mapLayout"><section className="mapStage"><div className="mapCompass"><Compass size={19} /> {selectedRegion}</div><div className="mapRoad roadOne" /><div className="mapRoad roadTwo" /><div className="mapMountain mountainOne" /><div className="mapMountain mountainTwo" />{regionPlaces.slice(0, 5).map((place, index) => <button key={place.id} className={`mapPin pin${index + 1}`} onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.address)}`, '_blank')} title={place.title}><MapPin size={28} fill="currentColor" /></button>)}<div className="mapLegend"><span><i className="goldDot" /> Места</span><span><i className="coralDot" /> Вы здесь</span></div>{coords && <div className="youAreHere" style={{ left: '50%', top: '52%' }}><span className="pulseDot" /><strong>{t(language, 'coordinates')}</strong><small>{coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}</small></div>}</section><aside className="mapSide"><div className="mapSideHead"><span className="eyebrow">{selectedRegion}</span><h2>{regionPlaces.length} мест рядом</h2><p>{t(language, 'openMap')} для построения маршрута.</p></div>{regionPlaces.slice(0, 4).map((place) => <button className="mapPlaceRow" key={place.id} onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.address)}`, '_blank')}><span>{categoryIcon(place.category)}</span><div><strong>{place.title}</strong><small>{place.address}</small></div><ExternalLink size={15} /></button>)}{coords && <div className="coordsCard"><LocateFixed size={18} /><div><strong>{t(language, 'coordinates')}</strong><span>{coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}</span></div></div>}</aside></div></div>;
}

function PhrasebookView({ language }: { language: Language }) { const [search, setSearch] = useState(''); const [category, setCategory] = useState('all'); const filtered = phrases.filter((phrase) => (category === 'all' || phrase.category === category)).filter((phrase) => `${phrase.ru} ${phrase.kk} ${phrase.en}`.toLowerCase().includes(search.toLowerCase())); return <div className="pageView"><PageHeader eyebrow="RU · KZ · EN" title={t(language, 'phraseLead')} text={t(language, 'phraseText')} /><label className="searchBox phraseSearch"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t(language, 'searchPhrase')} /></label><div className="categoryChips">{[['all', 'all'], ['basics', 'basics'], ['food', 'food'], ['transport', 'tours'], ['emergency', 'sos']].map(([id, label]) => <button key={id} className={category === id ? 'active' : ''} onClick={() => setCategory(id)}>{label === 'all' ? t(language, 'all') : label === 'food' ? t(language, 'food') : label === 'transport' ? 'Транспорт' : label === 'emergency' ? 'SOS' : 'Базовые'}</button>)}</div><div className="phraseGrid">{filtered.map((phrase) => <article className="phraseCard" key={phrase.id}><div className="phraseTop"><span>RU</span><strong>{phrase.ru}</strong></div><div className="phraseTranslation"><span>KZ</span><strong>{phrase.kk}</strong></div><div className="phraseBottom"><span>{t(language, 'transcription')}</span><strong>{phrase.tr}</strong><button onClick={() => navigator.clipboard?.writeText(phrase.kk)} aria-label={t(language, 'use')}><Check size={15} /></button></div></article>)}</div></div>; }

function TipsView({ language }: { language: Language }) { const [active, setActive] = useState(0); return <div className="pageView"><PageHeader eyebrow="ENCYCLOPEDIA · {selectedRegion}" title={t(language, 'tipsLead')} text="Практические знания от местных жителей и команды Salem KZ." /><div className="tipsLayout"><div className="tipsList">{tips.map((tip, index) => <button key={tip.title} className={active === index ? 'active' : ''} onClick={() => setActive(index)}><span className="tipNumber">0{index + 1}</span><span><small>{tip.category}</small><strong>{tip.title}</strong></span><ChevronRight size={17} /></button>)}</div><article className="tipArticle"><span className="placeBadge">{tips[active].category}</span><h2>{tips[active].title}</h2><p>{tips[active].text}</p><div className="tipAdvice"><CircleHelp size={18} /><span>Сохраните совет перед поездкой и поделитесь им с группой.</span></div></article></div></div>; }

function LawsView({ language }: { language: Language }) { const [open, setOpen] = useState(0); return <div className="pageView"><PageHeader eyebrow="KAZAKHSTAN · 112" title={t(language, 'lawsLead')} text="Обновляемая база правил для иностранных граждан и путешественников." /><section className="emergencyGrid"><EmergencyCard icon={<Phone />} title={t(language, 'rescue')} number="112" tone="red" /><EmergencyCard icon={<ShieldAlert />} title={t(language, 'police')} number="102" tone="blue" /><EmergencyCard icon={<Plus />} title={t(language, 'ambulance')} number="103" tone="green" /></section><SectionHeading title="Правила и документы" /><div className="lawList">{laws.map((item, index) => <article className={`lawItem ${open === index ? 'open' : ''}`} key={item.title}><button onClick={() => setOpen(open === index ? -1 : index)}><span><FileText size={19} /><strong>{item.title}</strong></span><ChevronDown size={18} /></button>{open === index && <p>{item.text}</p>}</article>)}</div></div>; }
function EmergencyCard({ icon, title, number, tone }: { icon: ReactNode; title: string; number: string; tone: string }) { return <a className={`emergencyCard ${tone}`} href={`tel:${number}`}><span>{icon}</span><div><small>Экстренный номер</small><strong>{title}</strong><b>{number}</b></div><Phone size={17} /></a>; }

function AuthModal({ language, mode, onModeChange, onClose }: { language: Language; mode: 'login' | 'register'; onModeChange: (mode: 'login' | 'register') => void; onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await setDoc(doc(db, 'users', credential.user.uid), {
          firstName: email.trim().split('@')[0],
          lastName: '',
          email: email.trim(),
          birthDate: '',
          citizenship: '',
          arrivedFrom: '',
          visitPurpose: '',
          visitRegion: '',
          daysInKz: 0,
          registrationDate: new Date().toISOString(),
        });
      }
      onClose();
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Не удалось выполнить вход.');
    } finally {
      setBusy(false);
    }
  };

  return <div className="authOverlay" role="dialog" aria-modal="true"><form className="authModal" onSubmit={submit}><button type="button" className="authClose" onClick={onClose} aria-label={t(language, 'close')}><X size={19} /></button><span className="authLogo"><img src="/icon.png" alt="" /></span><span className="eyebrow">SALEM KZ · {t(language, mode === 'login' ? 'online' : 'guest')}</span><h2>{t(language, mode === 'login' ? 'signInTitle' : 'createAccountTitle')}</h2><label>{t(language, 'email')}<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="mail@example.com" autoComplete="email" required /></label><label>{t(language, 'password')}<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} required /></label>{error && <p className="authError">{error}</p>}<button className="authSubmit" type="submit" disabled={busy}>{busy ? '...' : mode === 'login' ? t(language, 'login') : t(language, 'createAccountAction')} <ArrowUpRight size={16} /></button><button type="button" className="authSwitch" onClick={() => { setError(''); onModeChange(mode === 'login' ? 'register' : 'login'); }}>{t(language, mode === 'login' ? 'switchToCreate' : 'switchToLogin')}</button></form></div>;
}

function ProfileView({ language, profilePhoto, onPhoto, favorites, bookings, notifications, documentReview, documentUrls, onDocumentUpload, userEmail, profileName, signedIn, onLogin, onSignOut }: { language: Language; profilePhoto: string | null; onPhoto: (event: ChangeEvent<HTMLInputElement>) => void; favorites: number; bookings: number; notifications: NotificationItem[]; documentReview: DocumentReview; documentUrls: { passportUrl: string; driverLicenseUrl: string }; onDocumentUpload: (type: 'passport' | 'license', event: ChangeEvent<HTMLInputElement>) => void; userEmail?: string | null; profileName: string; signedIn: boolean; onLogin: () => void; onSignOut: () => void }) {
  const statusTitle = documentReview.status === 'approved' ? t(language, 'approved') : documentReview.status === 'rejected' ? t(language, 'rejected') : documentReview.status === 'pending' ? t(language, 'pending') : t(language, 'noDocuments');
  const statusIcon = documentReview.status === 'approved' ? <Check size={17} /> : documentReview.status === 'rejected' ? <ShieldAlert size={17} /> : <FileText size={17} />;
  return <div className="pageView"><PageHeader eyebrow="SALEM KZ ACCOUNT" title={t(language, 'profileLead')} text={t(language, 'privacy')} /><section className="profileHero"><div className="profileAvatar">{profilePhoto ? <img src={profilePhoto} alt="Профиль" /> : <UserRound size={42} />}</div><div><h2>{signedIn ? profileName : t(language, 'guest')}</h2><p>{signedIn ? userEmail : 'guest@salem.kz'}</p><label className="photoButton"><Camera size={16} /> {t(language, 'addPhoto')}<input type="file" accept="image/*" onChange={onPhoto} /></label></div><button className="profileLogin" onClick={signedIn ? onSignOut : onLogin}>{signedIn ? <LogOut size={16} /> : <LockKeyhole size={16} />} {signedIn ? t(language, 'signOut') : t(language, 'login')}</button></section><div className="profileStats"><StatCard icon={<Heart />} value={String(favorites)} label={t(language, 'routeText')} /><StatCard icon={<CalendarDays />} value={String(bookings)} label={t(language, 'bookings')} /><StatCard icon={<Bell />} value={String(notifications.length)} label={t(language, 'notifications')} /></div><div className="profileFeatureGrid"><section className="settingsPanel documentPanel"><SectionHeading title={t(language, 'documents')} /><div className={`documentStatusWeb ${documentReview.status}`}>{statusIcon}<div><strong>{statusTitle}</strong>{documentReview.status === 'rejected' && documentReview.reason && <small>{t(language, 'documentReason')}: {documentReview.reason}</small>}{documentReview.status === 'pending' && <small>{t(language, 'documentUploadHint')}</small>}</div></div><div className="documentUploadGrid"><DocumentUploadRow language={language} title={t(language, 'passport')} url={documentUrls.passportUrl} onChange={(event) => onDocumentUpload('passport', event)} /><DocumentUploadRow language={language} title={t(language, 'driverLicense')} url={documentUrls.driverLicenseUrl} onChange={(event) => onDocumentUpload('license', event)} /></div></section><section className="settingsPanel notificationPanel"><SectionHeading title={t(language, 'latestNotifications')} />{notifications.length === 0 ? <div className="notificationEmpty"><Bell size={20} /><span>{signedIn ? t(language, 'noNotifications') : t(language, 'login')}</span></div> : <div className="profileNotifications">{notifications.map((item) => <article className={`notificationItem ${item.isRead ? '' : 'unread'}`} key={item.id}><span><Bell size={15} /></span><div><strong>{item.title}</strong><p>{item.message}</p><small>{formatNotificationDate(item.createdAt)}</small></div></article>)}</div>}</section></div><div className="profileColumns"><section className="settingsPanel"><SectionHeading title={t(language, 'settings')} /><SettingRow icon={<CreditCard />} title="Платёжные карты" value="Не добавлены" /><SettingRow icon={<Settings2 />} title={t(language, 'settings')} value="" /></section><section className="settingsPanel"><SectionHeading title={t(language, 'language')} /><div className="languageCards">{(['ru', 'kk', 'en'] as Language[]).map((item) => <button className={language === item ? 'active' : ''} key={item}><span>{item === 'ru' ? '🇷🇺' : item === 'kk' ? '🇰🇿' : '🇬🇧'}</span>{item === 'ru' ? 'Русский' : item === 'kk' ? 'Қазақша' : 'English'}{language === item && <Check size={16} />}</button>)}</div><button className="logoutRow" onClick={signedIn ? onSignOut : onLogin}><LogOut size={17} /> {signedIn ? t(language, 'signOut') : t(language, 'login')}</button></section></div></div>;
}
function DocumentUploadRow({ language, title, url, onChange }: { language: Language; title: string; url: string; onChange: (event: ChangeEvent<HTMLInputElement>) => void }) { return <div className="documentUploadRow"><div><FileText size={18} /><strong>{title}</strong></div>{url && <a className="documentLink" href={url} target="_blank" rel="noreferrer">{t(language, 'viewDocument')} <ExternalLink size={13} /></a>}<label className="documentUploadButton"><Camera size={15} /> {t(language, 'uploadDocument')}<input type="file" accept="image/*" onChange={onChange} /></label></div>; }
function formatNotificationDate(value: string) { if (!value) return ''; const date = new Date(value); return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
function StatCard({ icon, value, label }: { icon: ReactNode; value: string; label: string }) { return <div className="profileStat"><span>{icon}</span><strong>{value}</strong><small>{label}</small></div>; }
function SettingRow({ icon, title, value }: { icon: ReactNode; title: string; value: string }) { return <button className="settingRow"><span>{icon}</span><div><strong>{title}</strong><small>{value}</small></div><ChevronRight size={16} /></button>; }
function EmptyState({ text }: { text: string }) { return <div className="emptyState"><Compass size={28} /><p>{text}</p></div>; }

export default App;

createRoot(document.getElementById('root')!).render(<App />);
