import { StrictMode, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { auth, db, storage } from './firebase';
import './styles.css';

type Page = 'home' | 'login' | 'register' | 'dashboard';
type CategoryId = 'stay' | 'tours' | 'fun' | 'food';
type DashboardSection = 'overview' | 'service' | 'pricing' | 'media' | 'contract' | 'billing';

type SupplierDraft = {
  category: CategoryId;
  regionMode: 'single' | 'network';
  regions: string[];
  legalName: string;
  brandName: string;
  bin: string;
  legalAddress: string;
  serviceAddress: string;
  director: string;
  phone: string;
  email: string;
  iban: string;
  bik: string;
  username: string;
  password: string;
  agree: boolean;
  serviceName: string;
  description: string;
  price: string;
  capacity: string;
  availability: string;
  menu: string;
  photos: string;
};

const regions = [
  'г. Астана', 'г. Алматы', 'г. Шымкент', 'Абайская область', 'Акмолинская область',
  'Актюбинская область', 'Алматинская область', 'Атырауская область', 'Восточно-Казахстанская область',
  'Жамбылская область', 'Жетысуская область', 'Западно-Казахстанская область', 'Карагандинская область',
  'Костанайская область', 'Кызылординская область', 'Мангистауская область', 'Павлодарская область',
  'Северо-Казахстанская область', 'Туркестанская область', 'Улытауская область',
];

const categories: Array<{ id: CategoryId; title: string; short: string; icon: string; accent: string }> = [
  { id: 'stay', title: 'Ночлег', short: 'Отели, гостевые дома и базы отдыха', icon: '01', accent: 'coral' },
  { id: 'tours', title: 'Джип-туры и такси', short: 'Транспорт, маршруты и сопровождение', icon: '02', accent: 'gold' },
  { id: 'fun', title: 'Развлечения', short: 'Экскурсии, активный отдых и события', icon: '03', accent: 'mint' },
  { id: 'food', title: 'Еда', short: 'Кафе, рестораны и национальная кухня', icon: '04', accent: 'blue' },
];

const initialDraft: SupplierDraft = {
  category: 'stay', regionMode: 'single', regions: [], legalName: '', brandName: '', bin: '', legalAddress: '',
  serviceAddress: '', director: '', phone: '', email: '', iban: '', bik: '', username: '', password: '',
  agree: false, serviceName: '', description: '', price: '', capacity: '', availability: '', menu: '', photos: '',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : fallback;
  } catch {
    return fallback;
  }
}

function App() {
  const [hasSupplier, setHasSupplier] = useState(false);
  const [page, setPage] = useState<Page>('home');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [registerStep, setRegisterStep] = useState(1);
  const [draft, setDraft] = useState<SupplierDraft>(() => readStorage('salem-supplier-draft', initialDraft));
  const [section, setSection] = useState<DashboardSection>('overview');
  const [notice, setNotice] = useState('');
  const [login, setLogin] = useState({ email: '', password: '' });
  const provisioningRef = useRef(false);

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      if (provisioningRef.current) return;
      if (!user) {
        setHasSupplier(false);
        setPage('home');
        return;
      }

      try {
        const supplierSnapshot = await getDoc(doc(db, 'suppliers', user.uid));
        if (!supplierSnapshot.exists()) {
          await signOut(auth);
          setNotice('Профиль поставщика не найден. Пройдите регистрацию.');
          return;
        }

        setDraft((current) => ({
          ...current,
          ...supplierSnapshot.data(),
          email: supplierSnapshot.data().email || user.email || current.email,
          password: '',
        } as SupplierDraft));
        setHasSupplier(true);
        setPage('dashboard');
      } catch {
        setNotice('Не удалось загрузить профиль поставщика. Проверьте подключение.');
      }
    });
  }, []);

  useEffect(() => {
    localStorage.setItem('salem-supplier-draft', JSON.stringify(draft));
  }, [draft]);

  const updateDraft = <K extends keyof SupplierDraft>(key: K, value: SupplierDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const openRegister = () => {
    setAuthMode('register');
    setRegisterStep(1);
    setNotice('');
    setPage('register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLogin = () => {
    setAuthMode('login');
    setNotice('');
    setPage('login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submitLogin = async (event: FormEvent) => {
    event.preventDefault();
    if (!login.email || !login.password) {
      setNotice('Введите email и пароль.');
      return;
    }
    try {
      await signInWithEmailAndPassword(auth, login.email.trim(), login.password);
      setNotice('');
      setSection('overview');
    } catch {
      setNotice('Не удалось войти. Проверьте email и пароль.');
    }
  };

  const submitRegistration = async () => {
    if (!draft.agree) {
      setNotice('Подтвердите согласие с договором.');
      return;
    }
    if (!draft.email || !draft.password || draft.password.length < 6) {
      setNotice('Укажите email и пароль не короче 6 символов.');
      return;
    }
    try {
      provisioningRef.current = true;
      const credential = await createUserWithEmailAndPassword(auth, draft.email.trim(), draft.password);
      const { password: _password, ...supplierData } = draft;
      await setDoc(doc(db, 'suppliers', credential.user.uid), {
        ...supplierData,
        ownerId: credential.user.uid,
        status: 'pending',
        contractStatus: 'pending',
        contractAcceptedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setDraft((current) => ({ ...current, password: '' }));
      setNotice('');
      setHasSupplier(true);
      setPage('dashboard');
      setSection('overview');
    } catch {
      provisioningRef.current = false;
      await signOut(auth).catch(() => undefined);
      setNotice('Не удалось создать аккаунт. Возможно, такой email уже зарегистрирован.');
    }
    provisioningRef.current = false;
  };

  const logout = async () => {
    await signOut(auth);
    setPage('home');
    setHasSupplier(false);
    setNotice('');
  };

  if (page === 'dashboard' && hasSupplier) {
    return <SupplierDashboard draft={draft} section={section} setSection={setSection} updateDraft={updateDraft} logout={logout} />;
  }

  if (page === 'login') {
    return <AuthPage mode="login" login={login} setLogin={setLogin} notice={notice} onSubmit={submitLogin} onRegister={openRegister} onHome={() => setPage('home')} />;
  }

  if (page === 'register') {
    return <Registration draft={draft} step={registerStep} notice={notice} updateDraft={updateDraft} onStep={setRegisterStep} onFinish={submitRegistration} onLogin={openLogin} onHome={() => setPage('home')} />;
  }

  return <Marketing onLogin={openLogin} onRegister={openRegister} />;
}

function Logo({ compact = false }: { compact?: boolean }) {
  return <div className={`logo ${compact ? 'logoCompact' : ''}`}><span className="logoMark">S</span><span><strong>Salem KZ</strong>{!compact && <small>Партнерская платформа</small>}</span></div>;
}

function Marketing({ onLogin, onRegister }: { onLogin: () => void; onRegister: () => void }) {
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  return <div className="marketingPage">
    <header className="publicHeader">
      <Logo />
      <nav className="publicNav">
        <button onClick={() => scrollTo('about')}>О сервисе</button>
        <button onClick={() => scrollTo('how')}>Как работает</button>
        <button onClick={() => scrollTo('pricing')}>Тарифы</button>
      </nav>
      <div className="headerActions"><button className="textButton" onClick={onLogin}>Войти</button><button className="primaryButton" onClick={onRegister}>Стать партнером</button></div>
    </header>

    <main>
      <section className="heroSection">
        <div className="heroContent">
          <p className="eyebrow">Salem KZ для бизнеса</p>
          <h1>Ваш сервис<br /><em>в маршруте туриста.</em></h1>
          <p className="heroCopy">Подключите гостиницу, тур, транспорт, развлечения или кафе к цифровому сервису для путешественников по Казахстану.</p>
          <div className="heroActions"><button className="primaryButton largeButton" onClick={onRegister}>Подключить компанию</button><button className="outlineButton largeButton" onClick={() => scrollTo('how')}>Посмотреть, как это работает</button></div>
          <div className="heroTrust"><span className="trustDot" /> Заявка, договор и кабинет поставщика в одном месте</div>
        </div>
        <div className="heroAside"><div className="floatingNote"><span>01</span><strong>Ваш регион.<br />Ваши гости.</strong><small>20 регионов Казахстана</small></div></div>
      </section>

      <section id="about" className="sectionBlock aboutSection">
        <div className="sectionIntro"><p className="eyebrow">О платформе</p><h2>Помогаем туристу<br />найти вас вовремя.</h2></div>
        <div className="aboutBody"><p>Salem KZ собирает в одном цифровом маршруте достопримечательности, сервисы и локальный бизнес. Поставщик управляет информацией сам, а турист видит актуальные условия прямо в мобильном приложении.</p><div className="statLine"><div><strong>20</strong><span>регионов</span></div><div><strong>4</strong><span>сферы услуг</span></div><div><strong>24/7</strong><span>доступ к кабинету</span></div></div></div>
      </section>

      <section className="sectionBlock categorySection"><div className="sectionIntro"><p className="eyebrow">Кому подойдет Salem KZ</p><h2>Одна платформа<br />для местного бизнеса.</h2></div><div className="categoryGrid">{categories.map((category) => <article className={`categoryCard ${category.accent}`} key={category.id}><span className="cardIndex">{category.icon}</span><h3>{category.title}</h3><p>{category.short}</p><button onClick={onRegister}>Подключить сферу <span>↗</span></button></article>)}</div></section>

      <section id="how" className="sectionBlock howSection"><div className="sectionIntro"><p className="eyebrow">Как это работает</p><h2>От заявки до первых гостей<br />без лишней переписки.</h2></div><div className="stepsGrid"><Step number="01" title="Выберите сферу и регион" text="Укажите, чем занимается компания и где вы принимаете туристов: в одном регионе или в нескольких." /><Step number="02" title="Заполните профиль" text="Добавьте реквизиты, контакты, описание услуг, цены, фотографии и свободные места." /><Step number="03" title="Подпишите договор" text="После проверки данных договор подписывается электронно, а доступ к кабинету активируется." /><Step number="04" title="Получайте заявки" text="Туристы находят вас в приложении, а вы обновляете информацию в любое удобное время." /></div></section>

      <section id="pricing" className="sectionBlock pricingSection"><div className="sectionIntro"><p className="eyebrow">Тарифы</p><h2>Выберите темп<br />для своего бизнеса.</h2><p>Тарифы доступа к платформе. Цены на ваши услуги вы устанавливаете самостоятельно.</p></div><div className="pricingGrid"><PriceCard title="Старт" price="Бесплатно" text="Для знакомства с платформой" items={['Профиль компании', 'Одна сфера услуг', 'Один регион']} onRegister={onRegister} /><PriceCard featured title="Партнер" price="от 9 900 ₸" text="Для активного бизнеса" items={['Все возможности Старт', 'Сеть регионов', 'Приоритетное размещение']} onRegister={onRegister} /><PriceCard title="Сеть" price="Индивидуально" text="Для крупных поставщиков" items={['Несколько компаний', 'Персональный менеджер', 'Расширенная аналитика']} onRegister={onRegister} /></div></section>

      <section className="ctaSection"><div><p className="eyebrow">Готовы начать?</p><h2>Пусть туристы<br />найдут вас первыми.</h2></div><button className="lightButton" onClick={onRegister}>Стать партнером <span>↗</span></button></section>
    </main>
    <footer className="publicFooter"><Logo compact /><span>© 2026 Salem KZ. Партнерская платформа цифрового туризма.</span><button onClick={onLogin}>Вход для партнеров</button></footer>
  </div>;
}

function Step({ number, title, text }: { number: string; title: string; text: string }) {
  return <article className="stepCard"><span>{number}</span><h3>{title}</h3><p>{text}</p></article>;
}

function PriceCard({ title, price, text, items, featured, onRegister }: { title: string; price: string; text: string; items: string[]; featured?: boolean; onRegister: () => void }) {
  return <article className={`priceCard ${featured ? 'featured' : ''}`}><div className="priceTop"><span>{title}</span>{featured && <b>Популярный</b>}</div><strong>{price}</strong><p>{text}</p><div className="priceItems">{items.map((item) => <span key={item}>✓ {item}</span>)}</div><button className={featured ? 'primaryButton' : 'outlineButton'} onClick={onRegister}>Выбрать тариф</button></article>;
}

function AuthPage({ mode, login, setLogin, notice, onSubmit, onRegister, onHome }: { mode: 'login'; login: { email: string; password: string }; setLogin: (value: { email: string; password: string }) => void; notice: string; onSubmit: (event: FormEvent) => void; onRegister: () => void; onHome: () => void }) {
  return <div className="authShell"><div className="authVisual"><button className="backLink" onClick={onHome}>← На главную</button><Logo /><div><p className="eyebrow">Кабинет поставщика</p><h1>Управляйте своим<br /><em>сервисом легко.</em></h1><p>Обновляйте цены, фотографии, меню и доступность в одном кабинете.</p></div></div><div className="authPanel"><div className="mobileLogo"><Logo /></div><div className="authHeader"><p className="eyebrow">Salem KZ</p><h2>{mode === 'login' ? 'С возвращением' : 'Создайте аккаунт'}</h2><p>{mode === 'login' ? 'Войдите в кабинет поставщика' : 'Регистрация доступна для поставщиков услуг'}</p></div><div className="authTabs"><button className="active">Войти</button><button onClick={onRegister}>Регистрация</button></div><form className="formStack" onSubmit={onSubmit}><Field label="Email"><input type="email" placeholder="name@company.kz" value={login.email} onChange={(event) => setLogin({ ...login, email: event.target.value })} /></Field><Field label="Пароль"><input type="password" placeholder="Введите пароль" value={login.password} onChange={(event) => setLogin({ ...login, password: event.target.value })} /></Field>{notice && <p className="formNotice">{notice}</p>}<button className="primaryButton fullButton" type="submit">Войти в кабинет <span>→</span></button></form><div className="authFooter"><span>Нет аккаунта?</span><button onClick={onRegister}>Стать поставщиком</button></div><div className="adminHint">Вход администратора находится в отдельной панели управления.</div></div></div>;
}

function Registration({ draft, step, notice, updateDraft, onStep, onFinish, onLogin, onHome }: { draft: SupplierDraft; step: number; notice: string; updateDraft: <K extends keyof SupplierDraft>(key: K, value: SupplierDraft[K]) => void; onStep: (step: number) => void; onFinish: () => void; onLogin: () => void; onHome: () => void }) {
  const next = () => {
    if (step === 2 && draft.regions.length === 0) return;
    if (step === 3 && (!draft.legalName || !draft.bin || !draft.phone || !draft.email)) return;
    if (step === 4 && (!draft.username || !draft.password)) return;
    onStep(Math.min(5, step + 1));
  };
  const selectedCategory = categories.find((item) => item.id === draft.category) ?? categories[0];
  return <div className="registrationShell"><header className="registrationHeader"><button className="backLink dark" onClick={onHome}>← Salem KZ</button><span>Регистрация поставщика</span><button className="textButton" onClick={onLogin}>Уже есть аккаунт? Войти</button></header><main className="registrationMain"><div className="registrationIntro"><p className="eyebrow">Шаг {step} из 5</p><h1>{step === 1 ? 'Начнем с вашей сферы.' : step === 2 ? 'Где вы работаете?' : step === 3 ? 'Расскажите о компании.' : step === 4 ? 'Создайте доступ.' : 'Проверьте и подтвердите.'}</h1><p>{step === 1 ? 'Выберите основное направление услуг.' : step === 2 ? 'Можно выбрать один регион или собрать сеть.' : step === 3 ? 'Эти данные будут использоваться в договоре и профиле.' : step === 4 ? 'Логин и пароль понадобятся для кабинета поставщика.' : 'Договор будет доступен для просмотра в личном кабинете.'}</p></div><div className="progressBar"><span style={{ width: `${step * 20}%` }} /></div><div className="registrationCard">{step === 1 && <div className="choiceGrid">{categories.map((category) => <button key={category.id} className={`choiceCard ${draft.category === category.id ? 'selected' : ''}`} onClick={() => updateDraft('category', category.id)}><span className="choiceNumber">{category.icon}</span><strong>{category.title}</strong><small>{category.short}</small></button>)}</div>}{step === 2 && <div className="regionForm"><div className="modeToggle"><button className={draft.regionMode === 'single' ? 'active' : ''} onClick={() => updateDraft('regionMode', 'single')}>Один регион</button><button className={draft.regionMode === 'network' ? 'active' : ''} onClick={() => updateDraft('regionMode', 'network')}>Сеть регионов</button></div><p className="fieldHelp">{draft.regionMode === 'single' ? 'Выберите регион работы компании.' : 'Отметьте все области, где работает ваша сеть.'}</p><div className="regionGrid">{regions.map((region) => <label className={`regionOption ${draft.regions.includes(region) ? 'selected' : ''}`} key={region}><input type="checkbox" checked={draft.regions.includes(region)} onChange={() => updateDraft('regions', draft.regions.includes(region) ? draft.regions.filter((item) => item !== region) : draft.regionMode === 'single' ? [region] : [...draft.regions, region])} /><span>{region}</span></label>)}</div></div>}{step === 3 && <div className="formGrid"><Field label="Юридическое название *"><input value={draft.legalName} onChange={(e) => updateDraft('legalName', e.target.value)} placeholder="ТОО «Название компании»" /></Field><Field label="Название для туристов"><input value={draft.brandName} onChange={(e) => updateDraft('brandName', e.target.value)} placeholder="Как вас увидят в приложении" /></Field><Field label="БИН *"><input value={draft.bin} onChange={(e) => updateDraft('bin', e.target.value)} placeholder="12 цифр" inputMode="numeric" /></Field><Field label="Руководитель"><input value={draft.director} onChange={(e) => updateDraft('director', e.target.value)} placeholder="ФИО руководителя" /></Field><Field label="Юридический адрес *" wide><input value={draft.legalAddress} onChange={(e) => updateDraft('legalAddress', e.target.value)} placeholder="Область, город, улица, дом" /></Field><Field label="Адрес оказания услуг"><input value={draft.serviceAddress} onChange={(e) => updateDraft('serviceAddress', e.target.value)} placeholder="Можно добавить позже" /></Field><Field label="Телефон *"><input value={draft.phone} onChange={(e) => updateDraft('phone', e.target.value)} placeholder="+7 700 000 00 00" /></Field><Field label="Email *"><input type="email" value={draft.email} onChange={(e) => updateDraft('email', e.target.value)} placeholder="company@mail.kz" /></Field><Field label="IBAN"><input value={draft.iban} onChange={(e) => updateDraft('iban', e.target.value)} placeholder="KZ..." /></Field><Field label="БИК банка"><input value={draft.bik} onChange={(e) => updateDraft('bik', e.target.value)} placeholder="8 символов" /></Field></div>}{step === 4 && <div className="formGrid narrow"><Field label="Логин или email *"><input value={draft.username} onChange={(e) => updateDraft('username', e.target.value)} placeholder="Ваш логин" /></Field><Field label="Пароль *"><input type="password" value={draft.password} onChange={(e) => updateDraft('password', e.target.value)} placeholder="Минимум 6 символов" /></Field><div className="selectedSummary"><span className="summaryIcon">{selectedCategory.icon}</span><div><small>Выбранная сфера</small><strong>{selectedCategory.title}</strong><p>{draft.regions.length ? draft.regions.join(', ') : 'Регион пока не выбран'}</p></div></div></div>}{step === 5 && <div className="agreementBox"><div className="agreementTop"><span className="documentIcon">DOC</span><div><h3>Договор оказания услуг</h3><p>Предварительная версия договора для ознакомления. Финальная версия будет доступна после подключения электронной подписи.</p></div><button className="outlineButton">Открыть договор</button></div><label className="agreementCheck"><input type="checkbox" checked={draft.agree} onChange={(e) => updateDraft('agree', e.target.checked)} /><span>Я ознакомился с договором и согласен на обработку данных компании.</span></label><div className="futureSignature"><span>ЭЦП</span><p>На следующем этапе здесь появится подключение электронной подписи.</p></div></div>}{notice && <p className="formNotice">{notice}</p>}<div className="registrationActions">{step > 1 && <button className="outlineButton" onClick={() => onStep(step - 1)}>← Назад</button>}<button className="primaryButton" onClick={step === 5 ? onFinish : next}>{step === 5 ? 'Завершить регистрацию' : 'Продолжить'} <span>→</span></button></div></div></main></div>;
}

function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return <label className={`field ${wide ? 'wideField' : ''}`}><span>{label}</span>{children}</label>;
}

function SupplierDashboard({ draft, section, setSection, updateDraft, logout }: { draft: SupplierDraft; section: DashboardSection; setSection: (section: DashboardSection) => void; updateDraft: <K extends keyof SupplierDraft>(key: K, value: SupplierDraft[K]) => void; logout: () => void }) {
  const category = categories.find((item) => item.id === draft.category) ?? categories[0];
  const [saved, setSaved] = useState('');
  const save = async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        setSaved('Сессия закончилась. Войдите снова.');
        return;
      }

    const { password: _password, ...supplierData } = draft;
    await setDoc(doc(db, 'suppliers', user.uid), {
      ...supplierData,
      ownerId: user.uid,
      updatedAt: new Date().toISOString(),
    }, { merge: true });

    if (draft.serviceName) {
      await setDoc(doc(db, 'services', user.uid), {
        ownerId: user.uid,
        supplierId: user.uid,
        title: draft.serviceName,
        name: draft.serviceName,
        description: draft.description,
        category: draft.category,
        categoryId: draft.category,
        regions: draft.regions,
        region: draft.regions[0] || '',
        address: draft.serviceAddress,
        phone: draft.phone,
        price: draft.price,
        capacity: draft.capacity,
        availability: draft.availability,
        menu: draft.menu,
        photos: draft.photos.split(',').map((photo) => photo.trim()).filter(Boolean),
        isActive: true,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
    }

      setSaved('Изменения сохранены в Firebase');
      window.setTimeout(() => setSaved(''), 2400);
    } catch {
      setSaved('Не удалось сохранить. Проверьте интернет и права доступа.');
    }
  };
  const nav = [
    ['overview', 'Обзор', 'Сводка кабинета'], ['service', 'Мой сервис', category.title], ['pricing', 'Цены и доступность', 'Тарифы и свободные места'],
    ['media', 'Контент', 'Фото, меню и описание'], ['contract', 'Договор', 'Документы и статус'], ['billing', 'Оплата', 'Тариф платформы'],
  ] as const;
  return <div className="dashboardShell"><aside className="dashboardSidebar"><Logo /><div className="supplierMini"><span className="avatar">{(draft.brandName || draft.legalName || 'П').slice(0, 1).toUpperCase()}</span><div><strong>{draft.brandName || draft.legalName || 'Новая компания'}</strong><small>{category.title}</small></div></div><nav className="dashboardNav">{nav.map(([id, title, sub]) => <button key={id} className={section === id ? 'active' : ''} onClick={() => setSection(id)}><span>{title}</span><small>{sub}</small></button>)}</nav><button className="logoutButton" onClick={logout}>Выйти из кабинета</button></aside><main className="dashboardMain"><header className="dashboardTop"><div><p className="eyebrow">Кабинет поставщика</p><h1>{nav.find(([id]) => id === section)?.[1]}</h1></div><div className="topStatus"><span className="statusDot" /> Профиль на проверке <button className="profileButton">{(draft.brandName || draft.legalName || 'П').slice(0, 1).toUpperCase()}</button></div></header>{saved && <div className="savedNotice">✓ {saved}</div>}{section === 'overview' && <DashboardOverview draft={draft} category={category} setSection={setSection} />}{section === 'service' && <ServiceSection draft={draft} category={category} updateDraft={updateDraft} save={save} />}{section === 'pricing' && <PricingSection draft={draft} category={category} updateDraft={updateDraft} save={save} />}{section === 'media' && <MediaSection draft={draft} category={category} updateDraft={updateDraft} save={save} />}{section === 'contract' && <ContractSection />}{section === 'billing' && <BillingSection />}</main></div>;
}

function DashboardOverview({ draft, category, setSection }: { draft: SupplierDraft; category: typeof categories[number]; setSection: (section: DashboardSection) => void }) {
  return <div className="dashboardContent"><section className="welcomeBanner"><div><p className="eyebrow">Добро пожаловать</p><h2>{draft.brandName || draft.legalName || 'Ваша компания'} может стать заметнее для туристов.</h2><p>Заполните профиль, добавьте услугу и актуальные условия. После проверки карточка появится в Salem KZ.</p><button className="lightButton" onClick={() => setSection('service')}>Заполнить профиль →</button></div><div className="bannerNumber">{category.icon}</div></section><div className="dashboardMetrics"><Metric value="0" label="Заявок" /><Metric value="—" label="Рейтинг" /><Metric value="0%" label="Заполненность профиля" /><Metric value="20" label="Регионов в сети" /></div><div className="dashboardColumns"><section className="dashPanel"><div className="panelHeading"><div><p className="eyebrow">Следующие шаги</p><h2>Подготовьте профиль</h2></div></div><div className="checkRows"><CheckRow done={Boolean(draft.legalName && draft.bin)} title="Добавить реквизиты компании" onClick={() => setSection('contract')} /><CheckRow done={Boolean(draft.serviceName)} title="Описать услугу" onClick={() => setSection('service')} /><CheckRow done={Boolean(draft.price)} title="Указать цену и доступность" onClick={() => setSection('pricing')} /><CheckRow done={Boolean(draft.photos)} title="Загрузить фотографии" onClick={() => setSection('media')} /></div></section><section className="dashPanel accentPanel"><p className="eyebrow">Ваши регионы</p><h2>{draft.regions.length || 0}</h2><p>{draft.regions.length ? draft.regions.join(', ') : 'Добавьте регион работы компании, чтобы начать.'}</p><button className="textButton" onClick={() => setSection('service')}>Изменить регионы →</button></section></div></div>;
}

function Metric({ value, label }: { value: string; label: string }) { return <div className="dashMetric"><span>{label}</span><strong>{value}</strong></div>; }
function CheckRow({ done, title, onClick }: { done: boolean; title: string; onClick: () => void }) { return <button className="checkRow" onClick={onClick}><span className={done ? 'check done' : 'check'}>{done ? '✓' : ''}</span><span>{title}</span><b>→</b></button>; }

function ServiceSection({ draft, category, updateDraft, save }: { draft: SupplierDraft; category: typeof categories[number]; updateDraft: <K extends keyof SupplierDraft>(key: K, value: SupplierDraft[K]) => void; save: () => void }) {
  return <div className="dashboardContent"><div className="contentLead"><div><p className="eyebrow">Карточка услуги</p><h2>{category.title}</h2><p>Эта информация будет видна туристам в мобильном приложении.</p></div><button className="primaryButton" onClick={save}>Сохранить изменения</button></div><section className="editPanel"><div className="formGrid"><Field label="Название услуги"><input value={draft.serviceName} onChange={(e) => updateDraft('serviceName', e.target.value)} placeholder={category.title === 'Еда' ? 'Например, ресторан «Дастархан»' : 'Название вашей услуги'} /></Field><Field label="Адрес оказания услуг"><input value={draft.serviceAddress} onChange={(e) => updateDraft('serviceAddress', e.target.value)} placeholder="Город, улица, ориентир" /></Field><Field label="Контакт для туристов"><input value={draft.phone} onChange={(e) => updateDraft('phone', e.target.value)} placeholder="Телефон или WhatsApp" /></Field><Field label="Короткое описание" wide><textarea value={draft.description} onChange={(e) => updateDraft('description', e.target.value)} placeholder="Расскажите о сервисе простыми словами" /></Field></div>{category.id === 'stay' && <div className="specificFields"><Field label="Количество мест"><input value={draft.capacity} onChange={(e) => updateDraft('capacity', e.target.value)} placeholder="Например, 24" /></Field><Field label="Свободные места"><input value={draft.availability} onChange={(e) => updateDraft('availability', e.target.value)} placeholder="Например, 8" /></Field></div>}{category.id === 'tours' && <div className="specificFields"><Field label="Вместимость транспорта"><input value={draft.capacity} onChange={(e) => updateDraft('capacity', e.target.value)} placeholder="Количество пассажиров" /></Field><Field label="Маршруты"><input value={draft.availability} onChange={(e) => updateDraft('availability', e.target.value)} placeholder="Например, Бозжыра — Тузбаир" /></Field></div>}{category.id === 'food' && <div className="specificFields"><Field label="Режим работы"><input value={draft.availability} onChange={(e) => updateDraft('availability', e.target.value)} placeholder="09:00–23:00" /></Field><Field label="Тип кухни"><input value={draft.capacity} onChange={(e) => updateDraft('capacity', e.target.value)} placeholder="Казахская, европейская" /></Field></div>}{category.id === 'fun' && <div className="specificFields"><Field label="Вместимость"><input value={draft.capacity} onChange={(e) => updateDraft('capacity', e.target.value)} placeholder="Количество гостей" /></Field><Field label="Продолжительность"><input value={draft.availability} onChange={(e) => updateDraft('availability', e.target.value)} placeholder="Например, 3 часа" /></Field></div>}</section></div>;
}

function PricingSection({ draft, category, updateDraft, save }: { draft: SupplierDraft; category: typeof categories[number]; updateDraft: <K extends keyof SupplierDraft>(key: K, value: SupplierDraft[K]) => void; save: () => void }) {
  return <div className="dashboardContent"><div className="contentLead"><div><p className="eyebrow">Условия для туристов</p><h2>Цены и доступность</h2><p>Изменения можно будет обновлять в любое время.</p></div><button className="primaryButton" onClick={save}>Сохранить изменения</button></div><section className="editPanel"><div className="formGrid"><Field label={`Цена ${category.id === 'food' ? 'от блюда' : 'за услугу'}`}><input value={draft.price} onChange={(e) => updateDraft('price', e.target.value)} placeholder="Например, 25 000 ₸" /></Field><Field label={category.id === 'stay' ? 'Свободные места' : 'Количество мест / слотов'}><input value={draft.availability} onChange={(e) => updateDraft('availability', e.target.value)} placeholder="Например, 8" /></Field><Field label="Валюта"><select defaultValue="KZT"><option value="KZT">₸ Казахстанский тенге</option><option value="USD">$ Доллар США</option></select></Field><Field label="Дополнительные условия" wide><textarea placeholder="Предоплата, сезонная цена, что включено в стоимость" /></Field></div></section><section className="availabilityCard"><div><span className="availabilityIcon">✓</span><div><strong>Сервис доступен для бронирования</strong><p>После подключения базы здесь появится календарь свободных дат и заявок.</p></div></div><button className="toggleOn">Доступен</button></section></div>;
}

function MediaSection({ draft, category, updateDraft, save }: { draft: SupplierDraft; category: typeof categories[number]; updateDraft: <K extends keyof SupplierDraft>(key: K, value: SupplierDraft[K]) => void; save: () => void }) {
  const uploadPhotos = async (files: FileList | null) => {
    const user = auth.currentUser;
    if (!user || !files?.length) return;
    const urls = await Promise.all(Array.from(files).map(async (file, index) => {
      const safeName = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
      const fileRef = storageRef(storage, `supplier-media/${user.uid}/${Date.now()}-${index}-${safeName}`);
      await uploadBytes(fileRef, file, { contentType: file.type });
      return getDownloadURL(fileRef);
    }));
    const current = draft.photos.split(',').map((photo) => photo.trim()).filter(Boolean);
    updateDraft('photos', [...current, ...urls].join(', '));
  };

  return <div className="dashboardContent"><div className="contentLead"><div><p className="eyebrow">Визуальный профиль</p><h2>Контент и меню</h2><p>Живые фотографии помогают туристам выбрать ваш сервис.</p></div><button className="primaryButton" onClick={save}>Сохранить изменения</button></div><section className="editPanel"><Field label="Ссылки на фотографии через запятую"><textarea value={draft.photos} onChange={(e) => updateDraft('photos', e.target.value)} placeholder="https://.../photo-1.jpg, https://.../photo-2.jpg" /></Field>{category.id === 'food' && <Field label="Меню и цены"><textarea value={draft.menu} onChange={(e) => updateDraft('menu', e.target.value)} placeholder="Бешбармак — 4 500 ₸\nКуырдак — 3 800 ₸" /></Field>}<div className="uploadMock"><div className="uploadIcon">+</div><strong>Добавить фотографии</strong><span>Файлы загрузятся в Firebase Storage и появятся в карточке сервиса.</span><label className="outlineButton">Выбрать файлы<input hidden type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => void uploadPhotos(event.target.files)} /></label></div></section></div>;
}

function ContractSection() { return <div className="dashboardContent"><div className="contentLead"><div><p className="eyebrow">Юридические документы</p><h2>Договор и документы</h2><p>Здесь будет храниться история проверки компании.</p></div></div><section className="contractStatus"><span className="statusIcon">!</span><div><p className="eyebrow">Текущий статус</p><h3>Профиль на проверке</h3><p>После подключения базы администратор сможет проверить реквизиты и подтвердить договор.</p></div><span className="statusBadge">На проверке</span></section><section className="documentList"><div><span>DOC</span><div><strong>Договор оказания услуг</strong><small>Версия для ознакомления</small></div><button className="outlineButton">Открыть</button></div><div><span>BIN</span><div><strong>Реквизиты компании</strong><small>Заполняются в профиле</small></div><button className="outlineButton">Изменить</button></div></section></div>; }
function BillingSection() { return <div className="dashboardContent"><div className="contentLead"><div><p className="eyebrow">Доступ к платформе</p><h2>Тариф и оплата</h2><p>Выберите подходящий план для размещения компании.</p></div></div><section className="billingCard"><div><span className="eyebrow">Текущий тариф</span><h3>Старт</h3><p>Профиль компании, одна сфера и один регион.</p></div><strong>Бесплатно</strong><button className="primaryButton">Выбрать тариф</button></section><div className="paymentHint"><strong>История платежей появится здесь</strong><span>После подключения оплаты можно будет продлевать доступ и получать счета.</span></div></div>; }

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
