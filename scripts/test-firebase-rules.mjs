import fs from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';

const projectId = 'salem-kz';

const testEnv = await initializeTestEnvironment({
  projectId,
  firestore: {
    rules: fs.readFileSync('firestore.rules', 'utf8'),
  },
  storage: {
    rules: fs.readFileSync('storage.rules', 'utf8'),
  },
});

const userProfile = {
  firstName: 'Alice',
  lastName: 'Tourist',
  email: 'alice@example.com',
  birthDate: '01.01.1990',
  citizenship: 'Казахстан',
  arrivedFrom: 'Казахстан',
  visitPurpose: 'Туризм',
  visitRegion: 'Мангистауская область',
  daysInKz: 7,
  registrationDate: '2026-06-19T00:00:00.000Z',
};

const booking = {
  userId: 'alice',
  userEmail: 'alice@example.com',
  serviceId: 'service-1',
  serviceTitle: 'Джип-тур',
  serviceCategory: 'taxi',
  region: 'Мангистауская область',
  status: 'new',
  price: '65000',
  priceUnit: 'KZT',
  vendorPhone: '+77000000000',
  address: 'Актау',
  coords: { lat: 43.65, lon: 51.16 },
  createdAt: '2026-06-19T00:00:00.000Z',
  updatedAt: '2026-06-19T00:00:00.000Z',
  comment: 'test',
};

async function seedBaseData() {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await db.doc('users/admin').set({ ...userProfile, email: 'admin@example.com', role: 'admin' });
    await db.doc('users/alice').set(userProfile);
    await db.doc('users/bob').set({ ...userProfile, email: 'bob@example.com' });
    await db.doc('bookings/booking-1').set(booking);
    await db.doc('notifications/n1').set({
      userId: 'alice',
      type: 'booking',
      title: 'Статус заявки изменен',
      message: 'Джип-тур: confirmed',
      status: 'confirmed',
      relatedId: 'booking-1',
      isRead: false,
      createdAt: '2026-06-19T00:00:00.000Z',
    });
  });
}

function clients() {
  return {
    anon: testEnv.unauthenticatedContext(),
    alice: testEnv.authenticatedContext('alice'),
    bob: testEnv.authenticatedContext('bob'),
    admin: testEnv.authenticatedContext('admin'),
  };
}

async function run(name, test) {
  try {
    await test();
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    console.error(error);
    process.exitCode = 1;
  }
}

try {
  await testEnv.clearFirestore();
  await testEnv.clearStorage();
  await seedBaseData();

  await run('user profile permissions', async () => {
    const { anon, alice, bob, admin } = clients();
    await assertFails(anon.firestore().doc('users/alice').get());
    await assertSucceeds(alice.firestore().doc('users/alice').get());
    await assertFails(bob.firestore().doc('users/alice').get());
    await assertSucceeds(admin.firestore().doc('users/alice').get());

    await assertSucceeds(alice.firestore().doc('users/alice').update({
      expoPushToken: 'ExponentPushToken[test]',
      pushNotificationsEnabled: true,
      pushTokenUpdatedAt: '2026-06-19T00:00:00.000Z',
    }));
    await assertSucceeds(alice.firestore().doc('users/alice').update({
      profilePhotoUrl: 'https://example.com/avatar.jpg',
      profilePhotoPath: 'avatars/alice/profile.jpg',
      profilePhotoUpdatedAt: '2026-06-22T00:00:00.000Z',
    }));
    await assertFails(alice.firestore().doc('users/alice').update({
      profilePhotoUrl: 'https://example.com/avatar.jpg',
      profilePhotoPath: 'avatars/bob/profile.jpg',
      profilePhotoUpdatedAt: '2026-06-22T00:00:00.000Z',
    }));
    await assertFails(alice.firestore().doc('users/alice').update({
      profilePhotoUrl: 'https://example.com/avatar.jpg',
      profilePhotoPath: 'avatars/bob/profile.jpg',
      role: 'admin',
    }));
    await assertFails(alice.firestore().doc('users/alice').update({ role: 'admin' }));
    await assertFails(alice.firestore().doc('users/alice').update({ documentStatus: 'approved' }));
    await assertFails(bob.firestore().doc('users/alice').update({ firstName: 'Hacked' }));
  });

  await run('user registration permissions', async () => {
    const charlie = testEnv.authenticatedContext('charlie');
    await assertSucceeds(charlie.firestore().doc('users/charlie').set(userProfile));
    await assertFails(charlie.firestore().doc('users/charlie-admin').set({ ...userProfile, role: 'admin' }));
    await assertFails(charlie.firestore().doc('users/bob-new').set(userProfile));
  });

  await run('supplier permissions', async () => {
    const { alice, bob, admin } = clients();
    const supplier = {
      ownerId: 'alice',
      category: 'stay',
      regionMode: 'single',
      regions: ['г. Алматы'],
      legalName: 'ТОО Salem Stay',
      brandName: 'Salem Stay',
      bin: '123456789012',
      legalAddress: 'Алматы',
      email: 'supplier@example.com',
      status: 'pending',
      contractStatus: 'pending',
    };

    await assertSucceeds(alice.firestore().doc('suppliers/alice').set(supplier));
    await assertSucceeds(alice.firestore().doc('suppliers/alice').get());
    await assertFails(bob.firestore().doc('suppliers/alice').get());
    await assertSucceeds(alice.firestore().doc('suppliers/alice').update({ brandName: 'Updated Stay' }));
    await assertFails(alice.firestore().doc('suppliers/alice').update({ status: 'approved' }));
    await assertSucceeds(alice.firestore().doc('services/alice').set({
      ownerId: 'alice',
      supplierId: 'alice',
      title: 'Salem Stay',
      category: 'stay',
      isActive: true,
    }));
    await assertFails(bob.firestore().doc('services/alice').set({
      ownerId: 'bob',
      supplierId: 'bob',
      title: 'Hacked',
    }));
    await assertSucceeds(admin.firestore().doc('suppliers/alice').update({ status: 'approved' }));
  });

  await run('document moderation permissions', async () => {
    const { alice, admin } = clients();
    await assertSucceeds(alice.firestore().doc('users/alice').update({
      passportUrl: 'https://example.com/passport.jpg',
      passportPath: 'documents/alice/passport.jpg',
      documentStatus: 'pending',
      documentRejectReason: '',
      documentUploadedAt: '2026-06-19T00:00:00.000Z',
    }));
    await assertFails(alice.firestore().doc('users/alice').update({ documentStatus: 'approved' }));
    await assertSucceeds(admin.firestore().doc('users/alice').update({
      documentStatus: 'approved',
      documentRejectReason: '',
      documentReviewedAt: '2026-06-19T00:00:00.000Z',
    }));
  });

  await run('booking permissions', async () => {
    const { alice, bob, admin } = clients();
    await assertSucceeds(alice.firestore().doc('bookings/alice-new').set(booking));
    await assertFails(alice.firestore().doc('bookings/alice-bad-status').set({ ...booking, status: 'confirmed' }));
    await assertFails(alice.firestore().doc('bookings/bob-booking').set({ ...booking, userId: 'bob' }));
    await assertSucceeds(alice.firestore().doc('bookings/booking-1').get());
    await assertFails(bob.firestore().doc('bookings/booking-1').get());
    await assertFails(alice.firestore().doc('bookings/booking-1').update({ status: 'confirmed' }));
    await assertSucceeds(admin.firestore().doc('bookings/booking-1').update({ status: 'confirmed' }));
  });

  await run('booking notification flow', async () => {
    const { alice, admin } = clients();
    const bookingRef = admin.firestore().doc('bookings/flow-booking');

    await assertSucceeds(alice.firestore().doc('bookings/flow-booking').set({ ...booking, status: 'new' }));
    await assertSucceeds(admin.firestore().doc('bookings/flow-booking').update({ status: 'confirmed' }));
    await assertSucceeds(admin.firestore().doc('notifications/flow-notification').set({
      userId: 'alice',
      type: 'booking',
      title: 'Статус заявки изменен',
      message: 'Джип-тур: Подтверждено',
      status: 'confirmed',
      relatedId: 'flow-booking',
      isRead: false,
      createdAt: '2026-06-19T00:00:00.000Z',
    }));

    const [savedBooking, savedNotification] = await Promise.all([
      bookingRef.get(),
      alice.firestore().doc('notifications/flow-notification').get(),
    ]);

    if (savedBooking.data()?.status !== 'confirmed') throw new Error('Booking status was not confirmed');
    if (savedNotification.data()?.relatedId !== 'flow-booking') throw new Error('Notification is not linked to booking');
  });

  await run('notification permissions', async () => {
    const { alice, bob, admin } = clients();
    await assertSucceeds(alice.firestore().doc('notifications/n1').get());
    await assertFails(bob.firestore().doc('notifications/n1').get());
    await assertSucceeds(alice.firestore().doc('notifications/n1').update({ isRead: true }));
    await assertFails(alice.firestore().doc('notifications/n1').update({ message: 'changed' }));
    await assertFails(alice.firestore().doc('notifications/user-created').set({
      userId: 'alice',
      title: 'bad',
      message: 'bad',
    }));
    await assertSucceeds(admin.firestore().doc('notifications/admin-created').set({
      userId: 'alice',
      title: 'ok',
      message: 'ok',
    }));
  });

  await run('content permissions', async () => {
    const { alice, admin } = clients();
    await assertSucceeds(alice.firestore().doc('places/p1').get());
    await assertFails(alice.firestore().doc('places/p1').set({ title: 'Hacked' }));
    await assertSucceeds(admin.firestore().doc('places/p1').set({ title: 'Бозжыра' }));
    await assertFails(alice.firestore().doc('services/s1').set({ title: 'Hacked' }));
    await assertSucceeds(admin.firestore().doc('services/s1').set({ title: 'Джип-тур' }));
  });

  await run('storage document permissions', async () => {
    const { alice, bob, admin } = clients();
    const image = new Uint8Array([1, 2, 3, 4]);
    const text = new Uint8Array([5, 6, 7, 8]);
    const alicePassport = alice.storage().ref('documents/alice/passport.jpg');

    await assertSucceeds(alicePassport.put(image, { contentType: 'image/jpeg' }));
    await assertFails(alice.storage().ref('documents/alice/passport.txt').put(text, { contentType: 'text/plain' }));
    await assertFails(alice.storage().ref('documents/bob/passport.jpg').put(image, { contentType: 'image/jpeg' }));
    await assertSucceeds(alicePassport.getMetadata());
    await assertFails(bob.storage().ref('documents/alice/passport.jpg').getMetadata());
    await assertSucceeds(admin.storage().ref('documents/alice/passport.jpg').getMetadata());
    await assertFails(alice.storage().ref('documents/alice/passport.jpg').delete());
    await assertSucceeds(admin.storage().ref('documents/alice/passport.jpg').delete());
  });

  await run('storage avatar permissions', async () => {
    const { alice, bob, admin } = clients();
    const image = new Uint8Array([1, 2, 3, 4]);
    const text = new Uint8Array([5, 6, 7, 8]);
    const aliceAvatar = alice.storage().ref('avatars/alice/profile.jpg');

    await assertSucceeds(aliceAvatar.put(image, { contentType: 'image/jpeg' }));
    await assertFails(alice.storage().ref('avatars/alice/profile.txt').put(text, { contentType: 'text/plain' }));
    await assertFails(alice.storage().ref('avatars/bob/profile.jpg').put(image, { contentType: 'image/jpeg' }));
    await assertSucceeds(aliceAvatar.getMetadata());
    await assertSucceeds(bob.storage().ref('avatars/alice/profile.jpg').getMetadata());
    await assertSucceeds(admin.storage().ref('avatars/alice/profile.jpg').getMetadata());
    await assertSucceeds(alice.storage().ref('avatars/alice/profile.jpg').delete());
    await assertFails(bob.storage().ref('avatars/alice/profile.jpg').delete());
  });

  await run('storage supplier media permissions', async () => {
    const { alice, bob, admin } = clients();
    const image = new Uint8Array([1, 2, 3, 4]);
    const alicePhoto = alice.storage().ref('supplier-media/alice/photo.jpg');

    await assertSucceeds(alicePhoto.put(image, { contentType: 'image/jpeg' }));
    await assertFails(alice.storage().ref('supplier-media/alice/photo.txt').put(image, { contentType: 'text/plain' }));
    await assertFails(bob.storage().ref('supplier-media/alice/other.jpg').put(image, { contentType: 'image/jpeg' }));
    await assertSucceeds(alicePhoto.getMetadata());
    await assertSucceeds(bob.storage().ref('supplier-media/alice/photo.jpg').getMetadata());
    await assertSucceeds(admin.storage().ref('supplier-media/alice/photo.jpg').getMetadata());
    await assertSucceeds(alicePhoto.delete());
  });
} finally {
  await testEnv.cleanup();
}

if (process.exitCode) {
  process.exit(process.exitCode);
}
