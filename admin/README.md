# Salem KZ Admin

Отдельная веб-админка для менеджеров Salem KZ. Проект подключается к той же Firebase-базе, что и мобильное приложение, и работает со старой схемой коллекций:

- `users`
- `places`
- `tips`
- `gov`
- `services`
- `regions`
- `countries`
- `visit_purposes`
- `bookings`
- Firebase Storage: `documents/{userId}/{fileName}`

## Запуск

```bash
cd admin
npm install
npm run dev
```

По умолчанию Vite откроется на `http://localhost:5174`.

## Деплой

Конфиг Firebase находится в корне проекта: `.firebaserc`, `firebase.json`, `firestore.rules`, `storage.rules`.

Первый раз нужно войти в Firebase CLI:

```bash
firebase login
```

Опубликовать правила Firestore и Storage:

```bash
npm run deploy:rules
```

Собрать и выложить админку на Firebase Hosting:

```bash
npm run deploy:hosting
```

Полный деплой правил и сайта:

```bash
npm run deploy:admin
```

После публикации админка будет доступна через Hosting URL проекта `salem-kz` в Firebase Console.

## Что уже есть

- вход менеджера через Firebase Auth;
- аналитический дашборд по пользователям, регионам и заявкам;
- CRM-таблица туристов с фильтрами;
- справочники регионов, стран и целей визита. Мобильное приложение читает эти коллекции и использует старые локальные списки как fallback;
- контент-менеджер для `places`, `tips`, `gov`, `services`;
- заявки из мобильного приложения в коллекции `bookings`: карточки для быстрой обработки, фильтры по статусу, поиск, подробности туриста/сервиса и смена статуса;
- очередь модерации документов: мобильное приложение загружает фото в Firebase Storage, а админка читает `passportUrl` / `driverLicenseUrl` из профиля пользователя.

Для боевой защиты нужно опубликовать Firebase Security Rules и Storage Rules, затем назначить роли администраторов.
