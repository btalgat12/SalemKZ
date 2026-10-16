import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import functions from 'firebase-functions/v1';

initializeApp();

const db = getFirestore();
const logger = functions.logger;
const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

function isExpoPushToken(token) {
  return typeof token === 'string' && /^ExponentPushToken\[.+\]$|^ExpoPushToken\[.+\]$/.test(token);
}

export const sendPushOnNotificationCreate = functions
  .region('us-central1')
  .firestore
  .document('notifications/{notificationId}')
  .onCreate(async (snapshot, context) => {
    const notification = snapshot.data();

    if (!notification?.userId) {
      logger.warn('Notification has no userId', { notificationId: context.params.notificationId });
      return;
    }

    const userSnapshot = await db.collection('users').doc(notification.userId).get();
    const user = userSnapshot.data();
    const token = user?.expoPushToken;

    if (!isExpoPushToken(token)) {
      logger.info('User has no valid Expo push token', { userId: notification.userId });
      return;
    }

    const message = {
      to: token,
      sound: 'default',
      title: notification.title || 'Salem KZ',
      body: notification.message || 'У вас новое уведомление',
      data: {
        notificationId: context.params.notificationId,
        type: notification.type || 'general',
        relatedId: notification.relatedId || '',
        status: notification.status || '',
      },
    };

    const response = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    const result = await response.json();

    if (!response.ok || result?.data?.status === 'error') {
      logger.error('Expo push send failed', { response: result, notificationId: context.params.notificationId });
      return;
    }

    await snapshot.ref.update({
      pushSent: true,
      pushSentAt: new Date().toISOString(),
      pushTicketId: result?.data?.id || '',
    });
  });
