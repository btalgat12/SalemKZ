import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  type DocumentData,
  type QuerySnapshot,
} from 'firebase/firestore';
import { db } from '../firebase';
import type {
  BookingItem,
  LegalItem,
  NotificationItem,
  PlaceItem,
  ReferenceItem,
  ServiceItem,
  SupplierItem,
  TipItem,
  TouristUser,
} from '../types';

export const collectionNames = {
  users: 'users',
  bookings: 'bookings',
  regions: 'regions',
  countries: 'countries',
  visitPurposes: 'visit_purposes',
  places: 'places',
  tips: 'tips',
  legal: 'gov',
  services: 'services',
  suppliers: 'suppliers',
  notifications: 'notifications',
} as const;

function withId<T>(snapshot: QuerySnapshot<DocumentData>) {
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  })) as T[];
}

export function subscribeCollection<T>(
  name: string,
  onData: (items: T[]) => void,
  maxItems = 200
) {
  const ref = query(collection(db, name), limit(maxItems));
  return onSnapshot(ref, (snapshot) => onData(withId<T>(snapshot)));
}

export function subscribeUsers(onData: (items: TouristUser[]) => void) {
  return subscribeCollection<TouristUser>(collectionNames.users, onData, 500);
}

export function subscribeBookings(onData: (items: BookingItem[]) => void) {
  return subscribeCollection<BookingItem>(collectionNames.bookings, onData, 500);
}

export function subscribeNotifications(onData: (items: NotificationItem[]) => void) {
  return subscribeCollection<NotificationItem>(collectionNames.notifications, onData, 500);
}

export function subscribeSuppliers(onData: (items: SupplierItem[]) => void) {
  return subscribeCollection<SupplierItem>(collectionNames.suppliers, onData, 500);
}

export async function updateSupplierStatus(
  supplier: SupplierItem,
  status: NonNullable<SupplierItem['status']>
) {
  return updateDoc(doc(db, collectionNames.suppliers, supplier.id), {
    status,
    updatedAt: new Date().toISOString(),
  });
}

export function subscribeReferences(
  name: 'regions' | 'countries' | 'visit_purposes',
  onData: (items: ReferenceItem[]) => void
) {
  const ref = query(collection(db, name), orderBy('sortOrder'));
  return onSnapshot(ref, (snapshot) => onData(withId<ReferenceItem>(snapshot)));
}

export async function fetchCollection<T>(name: string) {
  const snapshot = await getDocs(collection(db, name));
  return withId<T>(snapshot);
}

export async function addReference(collectionName: string, item: Omit<ReferenceItem, 'id'>) {
  return addDoc(collection(db, collectionName), item);
}

export async function seedReferenceList(collectionName: string, values: string[]) {
  const snapshot = await getDocs(collection(db, collectionName));
  const existing = new Set(
    snapshot.docs
      .map((item) => String(item.data().name || '').trim())
      .filter(Boolean)
  );
  const missingItems = values.filter((value) => !existing.has(value));

  await Promise.all(
    missingItems.map((value, index) =>
      addReference(collectionName, {
        name: value,
        code: '',
        isActive: true,
        sortOrder: existing.size + index + 1,
      })
    )
  );

  return missingItems.length;
}

export async function seedCollectionByTitle<T extends { title?: string }>(collectionName: string, items: T[]) {
  const snapshot = await getDocs(collection(db, collectionName));
  const existing = new Set(
    snapshot.docs
      .map((item) => String(item.data().title || '').trim())
      .filter(Boolean)
  );
  const missingItems = items.filter((item) => item.title && !existing.has(item.title));

  await Promise.all(missingItems.map((item) => addDoc(collection(db, collectionName), item)));

  return missingItems.length;
}

export async function updateReference(collectionName: string, id: string, patch: Partial<ReferenceItem>) {
  return updateDoc(doc(db, collectionName, id), patch);
}

export async function deleteReference(collectionName: string, id: string) {
  return deleteDoc(doc(db, collectionName, id));
}

async function createNotification(item: Omit<NotificationItem, 'id' | 'createdAt' | 'isRead'>) {
  return addDoc(collection(db, collectionNames.notifications), {
    ...item,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
}

export async function updateBookingStatus(booking: BookingItem, status: BookingItem['status']) {
  const nextStatus = status || 'new';
  if ((booking.status || 'new') === nextStatus) return;

  await updateDoc(doc(db, collectionNames.bookings, booking.id), {
    status: nextStatus,
    updatedAt: new Date().toISOString(),
  });

  if (booking.userId) {
    const statusLabel = {
      new: 'Новая',
      processing: 'В обработке',
      confirmed: 'Подтверждено',
      cancelled: 'Отменено',
    }[nextStatus];

    await createNotification({
      userId: booking.userId,
      type: 'booking',
      title: 'Статус заявки изменен',
      message: `${booking.serviceTitle || 'Ваша заявка'}: ${statusLabel}`,
      status: nextStatus,
      relatedId: booking.id,
    });
  }
}

export async function updateDocumentStatus(
  user: TouristUser,
  status: TouristUser['documentStatus'],
  reason = ''
) {
  await updateDoc(doc(db, collectionNames.users, user.id), {
    documentStatus: status,
    documentRejectReason: reason,
    documentReviewedAt: new Date().toISOString(),
  });

  await createNotification({
    userId: user.id,
    type: 'document',
    title: status === 'approved' ? 'Документ одобрен' : 'Документ отклонен',
    message: status === 'approved'
      ? 'Ваш документ проверен и одобрен.'
      : `Ваш документ отклонен.${reason ? ` Причина: ${reason}` : ''}`,
    status,
    relatedId: user.id,
  });
}

export async function savePlace(item: Partial<PlaceItem>) {
  if (item.id) {
    const { id, ...patch } = item;
    return updateDoc(doc(db, collectionNames.places, id), patch);
  }
  return addDoc(collection(db, collectionNames.places), item);
}

export async function saveTip(item: Partial<TipItem>) {
  if (item.id) {
    const { id, ...patch } = item;
    return updateDoc(doc(db, collectionNames.tips, id), patch);
  }
  return addDoc(collection(db, collectionNames.tips), item);
}

export async function saveLegal(item: Partial<LegalItem>) {
  if (item.id) {
    const { id, ...patch } = item;
    return updateDoc(doc(db, collectionNames.legal, id), patch);
  }
  return addDoc(collection(db, collectionNames.legal), item);
}

export async function saveService(item: Partial<ServiceItem>) {
  if (item.id) {
    const { id, ...patch } = item;
    return updateDoc(doc(db, collectionNames.services, id), patch);
  }
  return addDoc(collection(db, collectionNames.services), item);
}
