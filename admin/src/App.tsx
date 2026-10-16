import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { auth, db } from './firebase';
import { countries, placeCategories, regionsKz, tipCategories, visitPurposes } from './constants';
import { demoLegal, demoPlaces, demoServices, demoTips } from './demoContent';
import {
  addReference,
  collectionNames,
  deleteReference,
  fetchCollection,
  saveLegal,
  savePlace,
  saveService,
  saveTip,
  seedCollectionByTitle,
  seedReferenceList,
  subscribeBookings,
  subscribeNotifications,
  subscribeSuppliers,
  subscribeReferences,
  subscribeUsers,
  updateBookingStatus,
  updateDocumentStatus,
  updateSupplierStatus,
  updateReference,
} from './services/firestore';
import type {
  AdminSection,
  BookingItem,
  DashboardStats,
  LegalItem,
  PlaceItem,
  ReferenceItem,
  ServiceItem,
  TipItem,
  TouristUser,
  NotificationItem,
  SupplierItem,
} from './types';

const sections: Array<{ id: AdminSection; label: string; description: string }> = [
  { id: 'dashboard', label: 'Дашборд', description: 'Поток туристов и заявки' },
  { id: 'users', label: 'CRM туристов', description: 'Анкеты, регионы, гражданство' },
  { id: 'references', label: 'Справочники', description: 'Регионы, страны, цели визита' },
  { id: 'places', label: 'Достопримечательности', description: 'Коллекция places' },
  { id: 'tips', label: 'Энциклопедия', description: 'Текущая коллекция tips' },
  { id: 'legal', label: 'Законы', description: 'Текущая коллекция gov' },
  { id: 'services', label: 'Бронирование', description: 'Services и bookings' },
  { id: 'documents', label: 'Документы', description: 'Очередь проверки' },
  { id: 'suppliers', label: 'Поставщики', description: 'Регистрация и проверка компаний' },
];

const referenceTabs = [
  { id: collectionNames.regions, label: 'Регионы' },
  { id: collectionNames.countries, label: 'Страны' },
  { id: collectionNames.visitPurposes, label: 'Цели визита' },
] as const;

const referenceDescriptions: Record<(typeof referenceTabs)[number]['id'], string> = {
  [collectionNames.regions]: 'Области и города РК, которые видит пользователь при регистрации и в фильтрах приложения.',
  [collectionNames.countries]: 'Список стран и гражданств для анкеты туриста. Ответы пользователей смотрите в CRM туристов.',
  [collectionNames.visitPurposes]: 'Список вариантов цели визита. Выбранная туристом цель сохраняется в CRM, а не добавляется сюда автоматически.',
};

const serviceCategories = [
  { id: 'stay', label: 'Ночлег' },
  { id: 'taxi', label: 'Джип-туры / Такси' },
  { id: 'food', label: 'Еда' },
  { id: 'guide', label: 'Гид' },
];

const bookingStatuses: Array<{ id: BookingItem['status']; label: string }> = [
  { id: 'new', label: 'Новая' },
  { id: 'processing', label: 'В обработке' },
  { id: 'confirmed', label: 'Подтверждено' },
  { id: 'cancelled', label: 'Отменено' },
];

const documentStatuses = [
  { id: 'pending', label: 'На проверке' },
  { id: 'approved', label: 'Одобрено' },
  { id: 'rejected', label: 'Отклонено' },
  { id: 'none', label: 'Нет документа' },
];

const adminRoles = new Set(['admin', 'manager', 'super_admin']);

function hasAdminAccess(profile: TouristUser | null) {
  return !!profile?.role && adminRoles.has(profile.role);
}

function normalizeDate(value: unknown) {
  if (!value) return '—';
  if (typeof value === 'string') return value.slice(0, 10);
  if (typeof value === 'object' && value && 'toDate' in value) {
    return (value as { toDate: () => Date }).toDate().toLocaleDateString('ru-RU');
  }
  return '—';
}

function displayName(user: TouristUser) {
  const name = [user.lastName, user.firstName].filter(Boolean).join(' ');
  return name || user.email || user.id;
}

function toDateInputValue(value: unknown) {
  const normalized = normalizeDate(value);
  if (normalized === '—') return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) return normalized;
  return '';
}

function bookingStatusLabel(status?: BookingItem['status']) {
  return bookingStatuses.find((item) => item.id === status)?.label || 'Новая';
}

function documentStatusLabel(status?: TouristUser['documentStatus']) {
  return documentStatuses.find((item) => item.id === (status || 'none'))?.label || 'Нет документа';
}

function notificationStatusLabel(notification?: NotificationItem) {
  if (!notification) return 'Уведомление еще не создано';
  if (notification.pushSent) return 'Push отправлен';
  return 'Уведомление создано, push ожидает токен';
}

function latestNotification(
  notifications: NotificationItem[],
  type: NotificationItem['type'],
  relatedId?: string
) {
  if (!relatedId) return undefined;
  return [...notifications]
    .filter((item) => item.type === type && item.relatedId === relatedId)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))[0];
}

function csvCell(value: unknown) {
  const text = String(value ?? '').replace(/\r?\n/g, ' ');
  return `"${text.replace(/"/g, '""')}"`;
}

function getTableHeaders(rows: Array<Record<string, unknown>>) {
  return rows.length === 0 ? [] : Object.keys(rows[0]);
}

function downloadBlob(fileName: string, content: BlobPart, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function downloadCsv(fileName: string, rows: Array<Record<string, unknown>>) {
  const headers = getTableHeaders(rows);
  if (headers.length === 0) return;

  const csv = [
    headers.map(csvCell).join(','),
    ...rows.map((row) => headers.map((header) => csvCell(row[header])).join(',')),
  ].join('\n');
  downloadBlob(fileName, `\uFEFF${csv}`, 'text/csv;charset=utf-8;');
}

function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function downloadExcel(fileName: string, rows: Array<Record<string, unknown>>) {
  const headers = getTableHeaders(rows);
  if (headers.length === 0) return;

  const table = `
    <html>
      <head>
        <meta charset="UTF-8" />
      </head>
      <body>
        <table>
          <thead>
            <tr>${headers.map((header) => `<th>${escapeHtml(header)}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${rows.map((row) => (
              `<tr>${headers.map((header) => `<td>${escapeHtml(row[header])}</td>`).join('')}</tr>`
            )).join('')}
          </tbody>
        </table>
      </body>
    </html>
  `;

  downloadBlob(fileName, `\uFEFF${table}`, 'application/vnd.ms-excel;charset=utf-8;');
}

function countBy<T>(items: T[], pick: (item: T) => string | undefined) {
  const map = new Map<string, number>();
  items.forEach((item) => {
    const key = pick(item)?.trim();
    if (!key) return;
    map.set(key, (map.get(key) || 0) + 1);
  });

  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
}

function touristExportRows(users: TouristUser[]) {
  return users.map((user) => ({
    id: user.id,
    name: displayName(user),
    email: user.email || '',
    citizenship: user.citizenship || '',
    arrivedFrom: user.arrivedFrom || '',
    visitPurpose: user.visitPurpose || '',
    visitRegion: user.visitRegion || '',
    daysInKz: user.daysInKz || '',
    birthDate: user.birthDate || '',
    documentStatus: documentStatusLabel(user.documentStatus),
    documentRejectReason: user.documentRejectReason || '',
    registrationDate: normalizeDate(user.registrationDate),
  }));
}

function bookingExportRows(bookings: BookingItem[]) {
  return bookings.map((booking) => ({
    id: booking.id,
    status: bookingStatusLabel(booking.status),
    tourist: booking.userEmail || booking.userId || '',
    service: booking.serviceTitle || booking.serviceId || '',
    category: booking.serviceCategory || '',
    region: booking.region || '',
    address: booking.address || '',
    price: booking.price || '',
    priceUnit: booking.priceUnit || '',
    vendorPhone: booking.vendorPhone || '',
    createdAt: normalizeDate(booking.createdAt),
    updatedAt: normalizeDate(booking.updatedAt),
    comment: booking.comment || '',
  }));
}

function Input({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="field fieldWide">
      <span>{label}</span>
      <textarea value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Не удалось войти');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="loginShell">
      <section className="loginHero">
        <p className="eyebrow">Salem KZ ERP</p>
        <h1>Админ-панель цифрового туризма</h1>
        <p>
          Управление туристами, контентом, правовой информацией, сервисами и заявками из одной
          панели.
        </p>
      </section>

      <form className="loginPanel" onSubmit={handleSubmit}>
        <h2>Вход менеджера</h2>
        <Input label="Email" value={email} onChange={setEmail} placeholder="admin@example.com" />
        <Input label="Пароль" value={password} onChange={setPassword} type="password" />
        {error && <p className="errorText">{error}</p>}
        <button className="primaryButton" disabled={loading || !email || !password}>
          {loading ? 'Проверяем...' : 'Войти'}
        </button>
        <p className="mutedText">
          Доступ должен быть дополнительно ограничен Firebase Security Rules и ролями.
        </p>
      </form>
    </main>
  );
}

function AccessDeniedScreen({ user, reason }: { user: User; reason: string }) {
  return (
    <main className="loginShell">
      <section className="loginHero">
        <p className="eyebrow">Salem KZ ERP</p>
        <h1>Доступ ограничен</h1>
        <p>
          Этот аккаунт авторизован в Firebase, но не имеет роли администратора. Для входа в
          панель в документе <strong>users/{user.uid}</strong> должно быть поле role со значением
          admin, manager или super_admin.
        </p>
        {reason && <p className="errorText">{reason}</p>}
      </section>

      <section className="loginPanel accessPanel">
        <h2>Текущий аккаунт</h2>
        <div className="accessInfo">
          <span>Email</span>
          <strong>{user.email || '—'}</strong>
        </div>
        <div className="accessInfo">
          <span>UID</span>
          <strong>{user.uid}</strong>
        </div>
        <button className="primaryButton" onClick={() => signOut(auth)}>
          Выйти и войти другим аккаунтом
        </button>
      </section>
    </main>
  );
}

function Dashboard({ users, bookings }: { users: TouristUser[]; bookings: BookingItem[] }) {
  const [seedStatus, setSeedStatus] = useState('');
  const stats: DashboardStats = useMemo(
    () => ({
      usersTotal: users.length,
      bookingsTotal: bookings.length,
      pendingBookings: bookings.filter((item) => item.status === 'new' || item.status === 'processing').length,
      pendingDocuments: users.filter((item) => item.passportBase64 || item.passportUrl).filter(
        (item) => item.documentStatus !== 'approved'
      ).length,
      topRegions: countBy(users, (item) => item.visitRegion),
      topPurposes: countBy(users, (item) => item.visitPurpose),
    }),
    [bookings, users]
  );

  const seedDemoContent = async () => {
    const [placesAdded, tipsAdded, legalAdded, servicesAdded] = await Promise.all([
      seedCollectionByTitle(collectionNames.places, demoPlaces),
      seedCollectionByTitle(collectionNames.tips, demoTips),
      seedCollectionByTitle(collectionNames.legal, demoLegal),
      seedCollectionByTitle(collectionNames.services, demoServices),
    ]);
    const total = placesAdded + tipsAdded + legalAdded + servicesAdded;
    setSeedStatus(
      total > 0
        ? `Контент добавлен: места ${placesAdded}, статьи ${tipsAdded}, правила ${legalAdded}, сервисы ${servicesAdded}.`
        : 'Стартовый контент уже есть.'
    );
  };

  return (
    <section className="sectionStack">
      <section className="panel">
        <header className="panelHeader">
          <div>
            <h2>Стартовое наполнение</h2>
            <p>Добавляет первые карточки для проверки мобильного приложения и админки.</p>
          </div>
          <button className="primaryButton" onClick={seedDemoContent}>
            Заполнить демо-контент
          </button>
        </header>
        <p className="referenceHint">
          После заполнения проверьте разделы: Достопримечательности, Энциклопедия, Законы, Сервисы и бронирование.
          Телефоны в демо-сервисах нужно заменить на реальные контакты партнеров.
        </p>
        {seedStatus && <p className="successText">{seedStatus}</p>}
      </section>
      <div className="metricGrid">
        <article className="metric">
          <span>Туристов</span>
          <strong>{stats.usersTotal}</strong>
        </article>
        <article className="metric">
          <span>Заявок</span>
          <strong>{stats.bookingsTotal}</strong>
        </article>
        <article className="metric">
          <span>В обработке</span>
          <strong>{stats.pendingBookings}</strong>
        </article>
        <article className="metric">
          <span>Документы</span>
          <strong>{stats.pendingDocuments}</strong>
        </article>
      </div>

      <div className="twoColumn">
        <ChartPanel title="Популярные области" items={stats.topRegions} />
        <ChartPanel title="Цели визита" items={stats.topPurposes} />
      </div>
    </section>
  );
}

function ChartPanel({ title, items }: { title: string; items: Array<{ name: string; count: number }> }) {
  const max = Math.max(...items.map((item) => item.count), 1);

  return (
    <section className="panel">
      <header className="panelHeader">
        <h2>{title}</h2>
      </header>
      <div className="barList">
        {items.length === 0 && <p className="emptyText">Пока нет данных</p>}
        {items.map((item) => (
          <div className="barRow" key={item.name}>
            <span>{item.name}</span>
            <div className="barTrack">
              <div className="barFill" style={{ width: `${Math.max((item.count / max) * 100, 8)}%` }} />
            </div>
            <strong>{item.count}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function UsersModule({ users, bookings }: { users: TouristUser[]; bookings: BookingItem[] }) {
  const [citizenship, setCitizenship] = useState('');
  const [purpose, setPurpose] = useState('');
  const [region, setRegion] = useState('');
  const [search, setSearch] = useState('');
  const [registeredFrom, setRegisteredFrom] = useState('');
  const [registeredTo, setRegisteredTo] = useState('');
  const [documentStatus, setDocumentStatus] = useState('');
  const [daysMin, setDaysMin] = useState('');
  const [daysMax, setDaysMax] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');

  const filtered = users.filter((user) => {
    const query = search.toLowerCase();
    const registrationDate = toDateInputValue(user.registrationDate);
    const days = Number(user.daysInKz || 0);
    const matchesSearch =
      !query ||
      displayName(user).toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query) ||
      user.id.toLowerCase().includes(query);
    const matchesCitizenship = !citizenship || user.citizenship === citizenship;
    const matchesPurpose = !purpose || user.visitPurpose === purpose;
    const matchesRegion = !region || user.visitRegion === region;
    const matchesDocumentStatus = !documentStatus || (user.documentStatus || 'none') === documentStatus;
    const matchesRegisteredFrom = !registeredFrom || (!!registrationDate && registrationDate >= registeredFrom);
    const matchesRegisteredTo = !registeredTo || (!!registrationDate && registrationDate <= registeredTo);
    const matchesDaysMin = !daysMin || days >= Number(daysMin);
    const matchesDaysMax = !daysMax || days <= Number(daysMax);
    return matchesSearch
      && matchesCitizenship
      && matchesPurpose
      && matchesRegion
      && matchesDocumentStatus
      && matchesRegisteredFrom
      && matchesRegisteredTo
      && matchesDaysMin
      && matchesDaysMax;
  });

  const citizenships = Array.from(new Set(users.map((item) => item.citizenship).filter(Boolean))) as string[];
  const purposes = Array.from(new Set(users.map((item) => item.visitPurpose).filter(Boolean))) as string[];
  const regions = Array.from(new Set(users.map((item) => item.visitRegion).filter(Boolean))) as string[];
  const selectedUser = users.find((user) => user.id === selectedUserId) || filtered[0];
  const selectedUserBookings = selectedUser ? bookings.filter((booking) => booking.userId === selectedUser.id) : [];

  const exportTouristsCsv = () => downloadCsv('salem-kz-tourists.csv', touristExportRows(filtered));
  const exportTouristsExcel = () => downloadExcel('salem-kz-tourists.xls', touristExportRows(filtered));

  return (
    <section className="panel">
      <header className="panelHeader">
        <div>
          <h2>CRM туристов</h2>
          <p>Фильтрация по анкетам из коллекции users</p>
        </div>
        <div className="buttonGroup">
          <button className="ghostButton" onClick={exportTouristsCsv} disabled={filtered.length === 0}>
            CSV
          </button>
          <button className="ghostButton" onClick={exportTouristsExcel} disabled={filtered.length === 0}>
            Excel
          </button>
        </div>
      </header>

      <div className="filters crmFilters">
        <input value={search} placeholder="Поиск по имени или email" onChange={(event) => setSearch(event.target.value)} />
        <SelectFilter label="Гражданство" value={citizenship} options={citizenships} onChange={setCitizenship} />
        <SelectFilter label="Цель" value={purpose} options={purposes} onChange={setPurpose} />
        <SelectFilter label="Регион" value={region} options={regions} onChange={setRegion} />
        <SelectFilter
          label="Документы"
          value={documentStatus}
          options={documentStatuses.map((item) => item.id)}
          onChange={setDocumentStatus}
          getOptionLabel={(value) => documentStatuses.find((item) => item.id === value)?.label || value}
        />
        <input type="date" value={registeredFrom} aria-label="Регистрация от" onChange={(event) => setRegisteredFrom(event.target.value)} />
        <input type="date" value={registeredTo} aria-label="Регистрация до" onChange={(event) => setRegisteredTo(event.target.value)} />
        <input type="number" value={daysMin} placeholder="Дней от" onChange={(event) => setDaysMin(event.target.value)} />
        <input type="number" value={daysMax} placeholder="Дней до" onChange={(event) => setDaysMax(event.target.value)} />
        <button
          className="ghostButton"
          onClick={() => {
            setCitizenship('');
            setPurpose('');
            setRegion('');
            setSearch('');
            setRegisteredFrom('');
            setRegisteredTo('');
            setDocumentStatus('');
            setDaysMin('');
            setDaysMax('');
          }}
        >
          Сбросить
        </button>
      </div>

      {selectedUser && (
        <section className="touristCard">
          <div className="touristCardHeader">
            <div>
              <span className={`statusPill ${selectedUser.documentStatus || 'none'}`}>
                {documentStatusLabel(selectedUser.documentStatus)}
              </span>
              <h3>{displayName(selectedUser)}</h3>
              <p>{selectedUser.email || selectedUser.id}</p>
            </div>
            <button className="ghostButton" onClick={() => setSelectedUserId('')}>
              Первая запись
            </button>
          </div>
          <div className="touristGrid">
            <div><span>Гражданство</span><strong>{selectedUser.citizenship || '—'}</strong></div>
            <div><span>Прибыл из</span><strong>{selectedUser.arrivedFrom || '—'}</strong></div>
            <div><span>Цель визита</span><strong>{selectedUser.visitPurpose || '—'}</strong></div>
            <div><span>Регион</span><strong>{selectedUser.visitRegion || '—'}</strong></div>
            <div><span>Дней в РК</span><strong>{selectedUser.daysInKz || '—'}</strong></div>
            <div><span>Дата рождения</span><strong>{selectedUser.birthDate || '—'}</strong></div>
            <div><span>Регистрация</span><strong>{normalizeDate(selectedUser.registrationDate)}</strong></div>
            <div><span>Роль</span><strong>{selectedUser.role || 'tourist'}</strong></div>
          </div>
          {selectedUser.documentRejectReason && (
            <p className="warningText">Причина отклонения документа: {selectedUser.documentRejectReason}</p>
          )}
          <div className="touristBookings">
            <strong>Заявки туриста: {selectedUserBookings.length}</strong>
            {selectedUserBookings.length === 0 ? (
              <p className="emptyText">У туриста пока нет заявок.</p>
            ) : (
              selectedUserBookings.slice(0, 4).map((booking) => (
                <div className="touristBookingRow" key={booking.id}>
                  <span>{booking.serviceTitle || booking.id}</span>
                  <span>{booking.region || '—'}</span>
                  <span>{bookingStatusLabel(booking.status)}</span>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      <div className="tableWrap">
        <table>
          <thead>
            <tr>
              <th>Турист</th>
              <th>Гражданство</th>
              <th>Цель</th>
              <th>Регион</th>
              <th>Дней</th>
              <th>Документы</th>
              <th>Регистрация</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((user) => (
              <tr
                key={user.id}
                className={selectedUser?.id === user.id ? 'selectedRow' : ''}
                onClick={() => setSelectedUserId(user.id)}
              >
                <td>
                  <strong>{displayName(user)}</strong>
                  <small>{user.email || user.id}</small>
                </td>
                <td>{user.citizenship || '—'}</td>
                <td>{user.visitPurpose || '—'}</td>
                <td>{user.visitRegion || '—'}</td>
                <td>{user.daysInKz || '—'}</td>
                <td>{documentStatusLabel(user.documentStatus)}</td>
                <td>{normalizeDate(user.registrationDate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SelectFilter({
  label,
  value,
  options,
  onChange,
  getOptionLabel,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  getOptionLabel?: (value: string) => string;
}) {
  return (
    <select value={value} aria-label={label} onChange={(event) => onChange(event.target.value)}>
      <option value="">{label}: все</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {getOptionLabel ? getOptionLabel(option) : option}
        </option>
      ))}
    </select>
  );
}

function RegionSelect({
  value,
  onChange,
  allowEmpty = true,
}: {
  value?: string;
  onChange: (value: string) => void;
  allowEmpty?: boolean;
}) {
  return (
    <label className="field">
      <span>Регион</span>
      <select value={value || ''} onChange={(event) => onChange(event.target.value)}>
        {allowEmpty && <option value="">Выбрать область</option>}
        {regionsKz.map((region) => (
          <option key={region} value={region}>
            {region}
          </option>
        ))}
      </select>
    </label>
  );
}

function ReferencesModule() {
  const [activeTab, setActiveTab] = useState<(typeof referenceTabs)[number]['id']>('regions');
  const [items, setItems] = useState<ReferenceItem[]>([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [seedStatus, setSeedStatus] = useState('');

  useEffect(() => subscribeReferences(activeTab, setItems), [activeTab]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    await addReference(activeTab, {
      name: name.trim(),
      code: code.trim(),
      isActive: true,
      sortOrder: items.length + 1,
    });
    setName('');
    setCode('');
  };

  const fillReferenceList = async (values: string[]) => {
    const addedCount = await seedReferenceList(activeTab, values);
    setSeedStatus(addedCount > 0 ? `Добавлено записей: ${addedCount}` : 'Все записи уже есть в справочнике.');
  };

  const fillAllReferences = async () => {
    const [regionsAdded, countriesAdded, purposesAdded] = await Promise.all([
      seedReferenceList(collectionNames.regions, regionsKz),
      seedReferenceList(collectionNames.countries, countries),
      seedReferenceList(collectionNames.visitPurposes, visitPurposes),
    ]);
    const total = regionsAdded + countriesAdded + purposesAdded;
    setSeedStatus(total > 0 ? `Все справочники обновлены. Добавлено записей: ${total}` : 'Все справочники уже заполнены.');
  };

  return (
    <section className="panel">
      <header className="panelHeader">
        <div>
          <h2>Справочники</h2>
          <p>Новый слой для динамических списков без пересборки APK</p>
        </div>
        <button className="primaryButton" onClick={fillAllReferences}>
          Заполнить все справочники
        </button>
      </header>

      <div className="segmented">
        {referenceTabs.map((tab) => (
          <button key={tab.id} className={activeTab === tab.id ? 'active' : ''} onClick={() => setActiveTab(tab.id)}>
            {tab.label}
          </button>
        ))}
      </div>

      <p className="referenceHint">{referenceDescriptions[activeTab]}</p>
      {seedStatus && <p className="successText">{seedStatus}</p>}

      <form className="inlineForm" onSubmit={handleSubmit}>
        <input value={name} placeholder="Название" onChange={(event) => setName(event.target.value)} />
        <input value={code} placeholder="Код, если нужен" onChange={(event) => setCode(event.target.value)} />
        <button className="primaryButton">Добавить</button>
      </form>

      {activeTab === collectionNames.regions && (
        <button className="ghostButton referenceFillButton" onClick={() => fillReferenceList(regionsKz)}>
          Заполнить области РК как в мобильном приложении
        </button>
      )}

      {activeTab === collectionNames.countries && (
        <button className="ghostButton referenceFillButton" onClick={() => fillReferenceList(countries)}>
          Заполнить страны как в мобильном приложении
        </button>
      )}

      {activeTab === collectionNames.visitPurposes && (
        <button className="ghostButton referenceFillButton" onClick={() => fillReferenceList(visitPurposes)}>
          Заполнить цели визита как в мобильном приложении
        </button>
      )}

      <div className="tableWrap">
        <table>
          <thead>
            <tr>
              <th>Название</th>
              <th>Код</th>
              <th>Активно</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td colSpan={4}>
                  <p className="emptyText">
                    Здесь пока пусто. Мобильное приложение временно использует встроенный список, но после заполнения
                    этого справочника будет брать актуальные варианты из Firebase.
                  </p>
                </td>
              </tr>
            )}
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  <input
                    value={item.name}
                    onChange={(event) => updateReference(activeTab, item.id, { name: event.target.value })}
                  />
                </td>
                <td>{item.code || '—'}</td>
                <td>
                  <input
                    type="checkbox"
                    checked={item.isActive !== false}
                    onChange={(event) => updateReference(activeTab, item.id, { isActive: event.target.checked })}
                  />
                </td>
                <td>
                  <button className="ghostDanger" onClick={() => deleteReference(activeTab, item.id)}>
                    Удалить
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const placeCategoryAliases: Record<string, string> = {
  nature: 'nature',
  'природа': 'nature',
  'табиғат': 'nature',
  holyplaces: 'holyPlaces',
  'holy places': 'holyPlaces',
  'святые места': 'holyPlaces',
  'духовные / религиозные места': 'holyPlaces',
  'духовные/религиозные места': 'holyPlaces',
  'киелі орындар': 'holyPlaces',
  canyons: 'canyons',
  canyon: 'canyons',
  'каньоны': 'canyons',
  beaches: 'beaches',
  beach: 'beaches',
  'пляжи': 'beaches',
  history: 'history',
  historical: 'history',
  'история': 'history',
  nearbyroutes: 'nearbyRoutes',
  'nearby routes': 'nearbyRoutes',
  routes: 'nearbyRoutes',
  route: 'nearbyRoutes',
  'маршруты рядом': 'nearbyRoutes',
};

function normalizePlaceCategoryId(value?: string) {
  const normalizedValue = String(value || '').trim().toLowerCase().replace(/[_-]+/g, ' ');
  return placeCategoryAliases[normalizedValue] || value || '';
}

function PlacesModule() {
  const [items, setItems] = useState<PlaceItem[]>([]);
  const [draft, setDraft] = useState<Partial<PlaceItem>>({});

  useEffect(() => {
    fetchCollection<PlaceItem>(collectionNames.places).then(setItems);
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await savePlace({
      ...draft,
      category: normalizePlaceCategoryId(draft.category),
      createdAt: draft.id ? draft.createdAt : draft.createdAt || new Date().toISOString(),
    });
    setDraft({});
    setItems(await fetchCollection<PlaceItem>(collectionNames.places));
  };

  return (
    <EditorShell title="Достопримечательности" subtitle="Совместимо с коллекцией places">
      <form className="editorForm" onSubmit={handleSubmit}>
        <Input label="Название" value={draft.title || ''} onChange={(value) => setDraft({ ...draft, title: value })} />
        <label className="field fieldWide">
          <span>Категория</span>
          <select
            value={normalizePlaceCategoryId(draft.category)}
            onChange={(event) => setDraft({ ...draft, category: event.target.value })}
          >
            <option value="">Выберите категорию</option>
            {placeCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
          <div className="categoryChoiceGrid">
            {placeCategories.map((category) => {
              const isActive = normalizePlaceCategoryId(draft.category) === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  className={`categoryChoice ${isActive ? 'active' : ''}`}
                  onClick={() => setDraft({ ...draft, category: category.id })}
                >
                  {category.label}
                </button>
              );
            })}
          </div>
        </label>
        <RegionSelect value={draft.region} onChange={(value) => setDraft({ ...draft, region: value })} />
        <Input label="Адрес" value={draft.address || ''} onChange={(value) => setDraft({ ...draft, address: value })} />
        <Input
          label="Порядок показа"
          type="number"
          value={draft.sortOrder === undefined ? '' : String(draft.sortOrder)}
          onChange={(value) => setDraft({ ...draft, sortOrder: value ? Number(value) : undefined })}
        />
        <label className="field">
          <span>Показывать в рекомендуемом</span>
          <input
            type="checkbox"
            checked={Boolean(draft.isRecommended)}
            onChange={(event) => setDraft({ ...draft, isRecommended: event.target.checked })}
          />
        </label>
        <Input
          label="Широта"
          type="number"
          value={draft.coords?.lat === undefined ? '' : String(draft.coords.lat)}
          onChange={(value) => setDraft({ ...draft, coords: { ...draft.coords, lat: value ? Number(value) : undefined } })}
        />
        <Input
          label="Долгота"
          type="number"
          value={draft.coords?.lon === undefined ? '' : String(draft.coords.lon)}
          onChange={(value) => setDraft({ ...draft, coords: { ...draft.coords, lon: value ? Number(value) : undefined } })}
        />
        <Input
          label="Фото URL через запятую"
          value={draft.images?.join(', ') || ''}
          onChange={(value) => setDraft({ ...draft, images: value.split(',').map((item) => item.trim()).filter(Boolean) })}
        />
        <Input
          label="Видео URL через запятую"
          value={draft.videos?.join(', ') || ''}
          onChange={(value) => setDraft({ ...draft, videos: value.split(',').map((item) => item.trim()).filter(Boolean) })}
        />
        <Input
          label="Бейджи через запятую"
          value={draft.badges?.join(', ') || ''}
          onChange={(value) => setDraft({ ...draft, badges: value.split(',').map((item) => item.trim()).filter(Boolean) })}
        />
        <label className="field">
          <span>Сложность маршрута</span>
          <select value={draft.difficulty || ''} onChange={(event) => setDraft({ ...draft, difficulty: event.target.value })}>
            <option value="">Не указано</option>
            <option value="Легкий">Легкий</option>
            <option value="Средний">Средний</option>
            <option value="Сложный">Сложный</option>
          </select>
        </label>
        <Input label="Длительность" value={draft.duration || ''} onChange={(value) => setDraft({ ...draft, duration: value })} />
        <Input label="Сезонность" value={draft.season || ''} onChange={(value) => setDraft({ ...draft, season: value })} />
        <TextArea label="Короткое описание" value={draft.shortDesc || ''} onChange={(value) => setDraft({ ...draft, shortDesc: value })} />
        <TextArea label="История" value={draft.story || ''} onChange={(value) => setDraft({ ...draft, story: value })} />
        <button className="primaryButton">{draft.id ? 'Сохранить' : 'Добавить место'}</button>
      </form>
      <ContentTable items={items} onEdit={setDraft} columns={['title', 'category', 'region', 'isRecommended', 'difficulty', 'duration', 'season']} />
    </EditorShell>
  );
}

function TipsModule() {
  const [items, setItems] = useState<TipItem[]>([]);
  const [draft, setDraft] = useState<Partial<TipItem>>({});
  const [body, setBody] = useState('');

  useEffect(() => {
    fetchCollection<TipItem>(collectionNames.tips).then(setItems);
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await saveTip({
      ...draft,
      items: body
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [subtitle, ...content] = line.split(':');
          return { subtitle: subtitle.trim(), content: content.join(':').trim() };
        }),
    });
    setDraft({});
    setBody('');
    setItems(await fetchCollection<TipItem>(collectionNames.tips));
  };

  return (
    <EditorShell title="Советы и энциклопедия" subtitle="Текущая мобильная коллекция tips">
      <form className="editorForm" onSubmit={handleSubmit}>
        <Input label="Заголовок" value={draft.title || ''} onChange={(value) => setDraft({ ...draft, title: value })} />
        <Input label="Иконка Ionicons" value={draft.icon || ''} onChange={(value) => setDraft({ ...draft, icon: value })} />
        <label className="field">
          <span>Категория</span>
          <select value={draft.category || ''} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>
            <option value="">Выбрать категорию</option>
            {tipCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
        </label>
        <RegionSelect value={draft.region} onChange={(value) => setDraft({ ...draft, region: value })} />
        <TextArea
          label="Разделы, по одному на строку: Подзаголовок: текст"
          value={body}
          onChange={setBody}
        />
        <button className="primaryButton">{draft.id ? 'Сохранить' : 'Добавить статью'}</button>
      </form>
      <ContentTable
        items={items}
        onEdit={(item) => {
          setDraft(item);
          setBody(
            (item.items || [])
              .map((row: { subtitle?: string; content?: string }) => `${row.subtitle || ''}: ${row.content || ''}`)
              .join('\n')
          );
        }}
        columns={['title', 'category', 'region', 'icon']}
      />
    </EditorShell>
  );
}

function LegalModule() {
  const [items, setItems] = useState<LegalItem[]>([]);
  const [draft, setDraft] = useState<Partial<LegalItem>>({ type: 'global' });

  useEffect(() => {
    fetchCollection<LegalItem>(collectionNames.legal).then(setItems);
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await saveLegal(draft);
    setDraft({ type: 'global' });
    setItems(await fetchCollection<LegalItem>(collectionNames.legal));
  };

  return (
    <EditorShell title="Законы и право" subtitle="Совместимо с текущей коллекцией gov">
      <form className="editorForm" onSubmit={handleSubmit}>
        <Input label="Заголовок" value={draft.title || ''} onChange={(value) => setDraft({ ...draft, title: value })} />
        <Input label="Иконка Ionicons" value={draft.icon || ''} onChange={(value) => setDraft({ ...draft, icon: value })} />
        <label className="field">
          <span>Тип</span>
          <select value={draft.type || 'global'} onChange={(event) => setDraft({ ...draft, type: event.target.value as LegalItem['type'] })}>
            <option value="global">Законодательство РК</option>
            <option value="regional">Региональные правила</option>
          </select>
        </label>
        <RegionSelect value={draft.region} onChange={(value) => setDraft({ ...draft, region: value })} />
        <TextArea label="Текст" value={draft.content || ''} onChange={(value) => setDraft({ ...draft, content: value })} />
        <button className="primaryButton">{draft.id ? 'Сохранить' : 'Добавить правило'}</button>
      </form>
      <ContentTable items={items} onEdit={setDraft} columns={['title', 'type', 'region']} />
    </EditorShell>
  );
}

function ServicesModule({ bookings, notifications }: { bookings: BookingItem[]; notifications: NotificationItem[] }) {
  const [items, setItems] = useState<ServiceItem[]>([]);
  const [draft, setDraft] = useState<Partial<ServiceItem>>({});
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'all' | BookingItem['status']>('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const filteredBookings = useMemo(
    () => {
      const query = bookingSearch.trim().toLowerCase();

      return [...bookings]
        .filter((booking) => bookingStatusFilter === 'all' || (booking.status || 'new') === bookingStatusFilter)
        .filter((booking) => {
          if (!query) return true;
          return [
            booking.serviceTitle,
            booking.serviceId,
            booking.userEmail,
            booking.userId,
            booking.region,
            booking.address,
            booking.vendorPhone,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(query);
        })
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    },
    [bookingSearch, bookingStatusFilter, bookings]
  );

  useEffect(() => {
    fetchCollection<ServiceItem>(collectionNames.services).then(setItems);
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await saveService(draft);
    setDraft({});
    setItems(await fetchCollection<ServiceItem>(collectionNames.services));
  };

  const exportBookingsCsv = () => downloadCsv('salem-kz-bookings.csv', bookingExportRows(filteredBookings));
  const exportBookingsExcel = () => downloadExcel('salem-kz-bookings.xls', bookingExportRows(filteredBookings));

  return (
    <section className="sectionStack">
      <ScenarioChecklist
        title="Проверка сценария: турист -> заявка -> решение админа"
        steps={[
          'В мобильном приложении турист открывает Сервисы и бронирование.',
          'Выбирает сервис и нажимает Забронировать.',
          'В этом разделе появляется новая заявка со статусом Новая.',
          'Менеджер меняет статус на В обработке, Подтверждено или Отменено.',
          'В профиле туриста появляется уведомление, а на телефоне приходит push, если токен уже сохранен.',
        ]}
      />
      <EditorShell title="Сервисы" subtitle="Туры, гиды, отели и рестораны из коллекции services">
        <form className="editorForm" onSubmit={handleSubmit}>
          <Input label="Название" value={draft.title || ''} onChange={(value) => setDraft({ ...draft, title: value })} />
          <label className="field">
            <span>Категория</span>
            <select value={draft.category || ''} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>
              <option value="">Выбрать</option>
              {serviceCategories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <RegionSelect value={draft.region} onChange={(value) => setDraft({ ...draft, region: value })} />
          <Input label="Адрес" value={draft.address || ''} onChange={(value) => setDraft({ ...draft, address: value })} />
          <Input label="Цена" value={draft.price || ''} onChange={(value) => setDraft({ ...draft, price: value })} />
          <Input label="Ед. цены" value={draft.priceUnit || ''} onChange={(value) => setDraft({ ...draft, priceUnit: value })} />
          <Input label="Телефон" value={draft.vendorPhone || ''} onChange={(value) => setDraft({ ...draft, vendorPhone: value })} />
          <Input
            label="Широта"
            type="number"
            value={draft.coords?.lat === undefined ? '' : String(draft.coords.lat)}
            onChange={(value) => setDraft({ ...draft, coords: { ...draft.coords, lat: value ? Number(value) : undefined } })}
          />
          <Input
            label="Долгота"
            type="number"
            value={draft.coords?.lon === undefined ? '' : String(draft.coords.lon)}
            onChange={(value) => setDraft({ ...draft, coords: { ...draft.coords, lon: value ? Number(value) : undefined } })}
          />
          <Input
            label="Свободных мест"
            type="number"
            value={String(draft.availableSpots || '')}
            onChange={(value) => setDraft({ ...draft, availableSpots: Number(value) })}
          />
          <Input label="Фото URL" value={draft.imageUrl || ''} onChange={(value) => setDraft({ ...draft, imageUrl: value })} />
          <TextArea label="Описание" value={draft.description || ''} onChange={(value) => setDraft({ ...draft, description: value })} />
          <button className="primaryButton">{draft.id ? 'Сохранить' : 'Добавить сервис'}</button>
        </form>
        <ContentTable items={items} onEdit={setDraft} columns={['title', 'category', 'region', 'address', 'availableSpots']} />
      </EditorShell>

      <section className="panel">
        <header className="panelHeader">
          <div>
            <h2>Заявки bookings</h2>
            <p>Карточки для быстрой обработки. Смена статуса создает уведомление и запускает push.</p>
          </div>
          <div className="buttonGroup">
            <button className="ghostButton" onClick={exportBookingsCsv} disabled={filteredBookings.length === 0}>
              CSV
            </button>
            <button className="ghostButton" onClick={exportBookingsExcel} disabled={filteredBookings.length === 0}>
              Excel
            </button>
          </div>
        </header>
        <div className="bookingToolbar">
          <label className="field">
            <span>Поиск</span>
            <input
              value={bookingSearch}
              placeholder="Турист, сервис, регион, телефон"
              onChange={(event) => setBookingSearch(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Статус</span>
            <select
              value={bookingStatusFilter}
              onChange={(event) => setBookingStatusFilter(event.target.value as 'all' | BookingItem['status'])}
            >
              <option value="all">Все заявки</option>
              {bookingStatuses.map((status) => (
                <option key={status.id} value={status.id}>
                  {status.label}
                </option>
              ))}
            </select>
          </label>
          <button className="ghostButton" onClick={() => { setBookingSearch(''); setBookingStatusFilter('all'); }}>
            Сбросить
          </button>
        </div>

        {filteredBookings.length === 0 ? (
          <p className="emptyText">
            {bookings.length === 0
              ? 'Заявок пока нет. Они появятся здесь после бронирования в мобильном приложении.'
              : 'По выбранным фильтрам заявок нет.'}
          </p>
        ) : (
          <div className="bookingGrid">
            {filteredBookings.slice(0, 8).map((booking) => (
              <article className="bookingItem" key={booking.id}>
                {(() => {
                  const notification = latestNotification(notifications, 'booking', booking.id);
                  return (
                    <>
                <div className="bookingItemHeader">
                  <div>
                    <span className="eyebrow">{booking.serviceCategory || 'service'}</span>
                    <h3>{booking.serviceTitle || booking.serviceId || booking.id}</h3>
                  </div>
                  <span className={`statusPill ${booking.status || 'new'}`}>
                    {bookingStatusLabel(booking.status)}
                  </span>
                </div>

                <p className={`pushState ${notification?.pushSent ? 'sent' : ''}`}>
                  {notificationStatusLabel(notification)}
                </p>

                <dl className="bookingDetails">
                  <div>
                    <dt>Турист</dt>
                    <dd>{booking.userEmail || booking.userId || '—'}</dd>
                  </div>
                  <div>
                    <dt>Регион</dt>
                    <dd>{booking.region || '—'}</dd>
                  </div>
                  <div>
                    <dt>Цена</dt>
                    <dd>{booking.price ? `${booking.price} ${booking.priceUnit || ''}` : '—'}</dd>
                  </div>
                  <div>
                    <dt>Телефон</dt>
                    <dd>{booking.vendorPhone || '—'}</dd>
                  </div>
                  <div>
                    <dt>Адрес</dt>
                    <dd>{booking.address || '—'}</dd>
                  </div>
                  <div>
                    <dt>Дата</dt>
                    <dd>{normalizeDate(booking.createdAt)}</dd>
                  </div>
                </dl>

                {booking.comment && <p className="bookingComment">{booking.comment}</p>}

                <div className="statusActions">
                  {bookingStatuses.map((status) => (
                    <button
                      key={status.id}
                      className={booking.status === status.id ? 'primaryButton' : 'ghostButton'}
                      onClick={() => updateBookingStatus(booking, status.id)}
                    >
                      {status.label}
                    </button>
                  ))}
                </div>
                    </>
                  );
                })()}
              </article>
            ))}
          </div>
        )}

        <div className="tableWrap">
          <table>
            <thead>
              <tr>
                <th>Заявка</th>
                <th>Турист</th>
                <th>Регион</th>
                <th>Статус</th>
                <th>Дата</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((booking) => (
                <tr key={booking.id}>
                  <td>
                    <strong>{booking.serviceTitle || booking.serviceId || booking.id}</strong>
                    <small>{booking.comment || '—'}</small>
                  </td>
                  <td>{booking.userEmail || booking.userId || '—'}</td>
                  <td>{booking.region || '—'}</td>
                  <td>
                    <select
                      value={booking.status || 'new'}
                      onChange={(event) => updateBookingStatus(booking, event.target.value as BookingItem['status'])}
                    >
                      {bookingStatuses.map((status) => (
                        <option key={status.id} value={status.id}>
                          {status.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>{normalizeDate(booking.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}

function DocumentsModule({ users, notifications }: { users: TouristUser[]; notifications: NotificationItem[] }) {
  const queue = users.filter((user) => user.passportBase64 || user.passportUrl || user.driverLicenseBase64 || user.driverLicenseUrl);
  const [reasons, setReasons] = useState<Record<string, string>>({});

  const rejectDocument = async (userId: string) => {
    const reason = reasons[userId]?.trim();
    if (!reason) {
      window.alert('Укажите причину отклонения. Турист увидит ее в профиле.');
      return;
    }

    const user = queue.find((item) => item.id === userId);
    if (user) {
      await updateDocumentStatus(user, 'rejected', reason);
    }
  };

  return (
    <section className="sectionStack">
      <ScenarioChecklist
        title="Проверка сценария: документ -> решение админа"
        steps={[
          'Турист открывает профиль в мобильном приложении.',
          'Загружает паспорт или водительское удостоверение.',
          'В этом разделе появляется карточка с фото документа.',
          'Менеджер нажимает Одобрить или указывает причину и нажимает Отклонить.',
          'В профиле туриста меняется статус, создается уведомление и отправляется push при наличии токена.',
        ]}
      />
      <section className="panel">
        <header className="panelHeader">
          <div>
            <h2>Модерация документов</h2>
            <p>Сканы из профилей пользователей. Решение сразу видно туристу.</p>
          </div>
        </header>

        {queue.length === 0 && <p className="emptyText">Очередь пустая. В профилях пока нет сканов документов.</p>}
        <div className="documentGrid">
          {queue.map((user) => {
            const image = user.passportUrl || user.driverLicenseUrl;
            const base64 = user.passportBase64 || user.driverLicenseBase64;
            const imageSource = image || (base64 ? `data:image/jpeg;base64,${base64}` : '');
            const notification = latestNotification(notifications, 'document', user.id);

            return (
              <article className="documentItem" key={user.id}>
                <div>
                  <h3>{displayName(user)}</h3>
                  <p>{user.email || user.id}</p>
                  <span className={`statusPill ${user.documentStatus || 'pending'}`}>
                    {documentStatusLabel(user.documentStatus || 'pending')}
                  </span>
                  <p className="documentHint">
                    {user.documentStatus === 'approved'
                      ? 'Турист видит в профиле: документ одобрен.'
                      : user.documentStatus === 'rejected'
                        ? `Турист видит отказ${user.documentRejectReason ? `: ${user.documentRejectReason}` : '.'}`
                        : 'После решения статус сразу появится в профиле туриста.'}
                  </p>
                  <p className={`pushState ${notification?.pushSent ? 'sent' : ''}`}>
                    {notificationStatusLabel(notification)}
                  </p>
                  <p className="documentHint">
                    {user.pushNotificationsEnabled ? 'Телефон готов получать push.' : 'Push-токен пока не сохранен. Нужно войти в APK и разрешить уведомления.'}
                  </p>
                </div>
                {imageSource ? <img src={imageSource} alt="Документ туриста" /> : <div className="documentPlaceholder">Нет превью</div>}
                <textarea
                  value={reasons[user.id] || ''}
                  placeholder="Причина отклонения, например: фото размыто или не видны данные"
                  onChange={(event) => setReasons((current) => ({ ...current, [user.id]: event.target.value }))}
                />
                <div className="rowActions">
                  <button className="primaryButton" onClick={() => updateDocumentStatus(user, 'approved')}>
                    Одобрить
                  </button>
                  <button className="ghostDanger" onClick={() => rejectDocument(user.id)}>
                    Отклонить
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </section>
  );
}

function EditorShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="panel">
      <header className="panelHeader">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

function ScenarioChecklist({ title, steps }: { title: string; steps: string[] }) {
  return (
    <section className="checklistPanel">
      <strong>{title}</strong>
      <ol>
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  );
}

function formatTableValue(column: string, value: unknown) {
  if (column === 'isRecommended') {
    return value ? 'Да' : 'Нет';
  }

  if (column === 'type') {
    if (value === 'global') return 'Законодательство РК';
    if (value === 'regional') return 'Региональные правила';
  }

  if (column === 'category') {
    const placeCategory = placeCategories.find((item) => item.id === value);
    if (placeCategory) return placeCategory.label;

    const tipCategory = tipCategories.find((item) => item.id === value);
    if (tipCategory) return tipCategory.label;
  }

  return String(value ?? '—');
}

function ContentTable<T extends { id: string }>({
  items,
  columns,
  onEdit,
}: {
  items: T[];
  columns: string[];
  onEdit: (item: T) => void;
}) {
  return (
    <div className="tableWrap">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
            <th>Действия</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              {columns.map((column) => (
                <td key={column}>{formatTableValue(column, (item as Record<string, unknown>)[column])}</td>
              ))}
              <td>
                <button className="ghostButton" onClick={() => onEdit(item)}>
                  Редактировать
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SuppliersModule({ suppliers }: { suppliers: SupplierItem[] }) {
  const [statusFilter, setStatusFilter] = useState<'all' | NonNullable<SupplierItem['status']>>('all');
  const filtered = suppliers.filter((supplier) => statusFilter === 'all' || supplier.status === statusFilter);

  return (
    <section className="panel">
      <header className="panelHeader">
        <div>
          <p className="eyebrow">Партнерская сеть</p>
          <h2>Поставщики</h2>
          <p>Проверка регистраций компаний и статуса доступа к платформе.</p>
        </div>
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
          <option value="all">Все статусы</option>
          <option value="pending">На проверке</option>
          <option value="approved">Одобрено</option>
          <option value="rejected">Отклонено</option>
        </select>
      </header>
      <div className="tableWrap">
        <table>
          <thead><tr><th>Компания</th><th>Сфера</th><th>Регионы</th><th>Контакты</th><th>Статус</th><th>Действие</th></tr></thead>
          <tbody>
            {filtered.length === 0 && <tr><td colSpan={6}>Зарегистрированных поставщиков пока нет.</td></tr>}
            {filtered.map((supplier) => (
              <tr key={supplier.id}>
                <td><strong>{supplier.brandName || supplier.legalName || 'Без названия'}</strong><small>{supplier.bin || 'БИН не указан'}</small></td>
                <td>{supplier.category || '—'}</td>
                <td>{supplier.regions?.join(', ') || '—'}</td>
                <td><span>{supplier.email || '—'}</span><small>{supplier.phone || ''}</small></td>
                <td><span className={`statusBadge ${supplier.status || 'pending'}`}>{supplier.status === 'approved' ? 'Одобрено' : supplier.status === 'rejected' ? 'Отклонено' : 'На проверке'}</span></td>
                <td><div className="statusActions"><button className="successButton" onClick={() => void updateSupplierStatus(supplier, 'approved')}>Одобрить</button><button className="dangerButton" onClick={() => void updateSupplierStatus(supplier, 'rejected')}>Отклонить</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [accessReady, setAccessReady] = useState(false);
  const [adminProfile, setAdminProfile] = useState<TouristUser | null>(null);
  const [accessError, setAccessError] = useState('');
  const [activeSection, setActiveSection] = useState<AdminSection>('dashboard');
  const [users, setUsers] = useState<TouristUser[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);

  useEffect(
    () =>
      onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        setAdminProfile(null);
        setAccessError('');
        setAccessReady(!currentUser);
        setAuthReady(true);
      }),
    []
  );

  useEffect(() => {
    if (!user) return;

    let isCurrent = true;
    setAccessReady(false);

    getDoc(doc(db, collectionNames.users, user.uid))
      .then((snapshot) => {
        if (!isCurrent) return;
        if (!snapshot.exists()) {
          setAccessError(`Документ users/${user.uid} не найден. Создайте его и добавьте role: "admin".`);
          setAdminProfile(null);
          return;
        }

        const profile = { id: snapshot.id, ...snapshot.data() } as TouristUser;
        if (!hasAdminAccess(profile)) {
          setAccessError(`В users/${user.uid} нет роли admin, manager или super_admin.`);
        }
        setAdminProfile(profile);
      })
      .catch((error) => {
        if (!isCurrent) return;
        setAccessError(
          error instanceof Error
            ? `Не удалось прочитать users/${user.uid}: ${error.message}`
            : `Не удалось прочитать users/${user.uid}. Проверьте Firestore Rules.`
        );
        setAdminProfile(null);
      })
      .finally(() => {
        if (!isCurrent) return;
        setAccessReady(true);
      });

    return () => {
      isCurrent = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user || !hasAdminAccess(adminProfile)) return undefined;
    const unsubscribeUsers = subscribeUsers(setUsers);
    const unsubscribeBookings = subscribeBookings(setBookings);
    const unsubscribeNotifications = subscribeNotifications(setNotifications);
    const unsubscribeSuppliers = subscribeSuppliers(setSuppliers);
    return () => {
      unsubscribeUsers();
      unsubscribeBookings();
      unsubscribeNotifications();
      unsubscribeSuppliers();
    };
  }, [adminProfile, user]);

  if (!authReady) {
    return <div className="loadingScreen">Загружаем админ-панель...</div>;
  }

  if (!user) {
    return <LoginScreen />;
  }

  if (!accessReady) {
    return <div className="loadingScreen">Проверяем роль менеджера...</div>;
  }

  if (!hasAdminAccess(adminProfile)) {
    return <AccessDeniedScreen user={user} reason={accessError} />;
  }

  const current = sections.find((item) => item.id === activeSection) || sections[0];

  return (
    <div className="appShell">
      <aside className="sidebar">
        <div className="brandBlock">
          <span className="brandMark">SK</span>
          <div>
            <strong>Salem KZ</strong>
            <small>Admin ERP</small>
          </div>
        </div>

        <nav className="navList">
          {sections.map((section) => (
            <button
              key={section.id}
              className={activeSection === section.id ? 'active' : ''}
              onClick={() => setActiveSection(section.id)}
            >
              <span>{section.label}</span>
              <small>{section.description}</small>
            </button>
          ))}
        </nav>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Модуль</p>
            <h1>{current.label}</h1>
            <p>{current.description}</p>
          </div>
          <div className="accountBox">
            <span>{user.email}</span>
            <button className="ghostButton" onClick={() => signOut(auth)}>
              Выйти
            </button>
          </div>
        </header>

        {activeSection === 'dashboard' && <Dashboard users={users} bookings={bookings} />}
        {activeSection === 'users' && <UsersModule users={users} bookings={bookings} />}
        {activeSection === 'references' && <ReferencesModule />}
        {activeSection === 'places' && <PlacesModule />}
        {activeSection === 'tips' && <TipsModule />}
        {activeSection === 'legal' && <LegalModule />}
        {activeSection === 'services' && <ServicesModule bookings={bookings} notifications={notifications} />}
        {activeSection === 'documents' && <DocumentsModule users={users} notifications={notifications} />}
        {activeSection === 'suppliers' && <SuppliersModule suppliers={suppliers} />}
      </main>
    </div>
  );
}

export default App;
