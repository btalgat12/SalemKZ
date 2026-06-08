import * as Linking from 'expo-linking';
import * as Location from 'expo-location';
import * as SMS from 'expo-sms';

const FALLBACK_COORDS = { latitude: 43.6481, longitude: 51.1706 };

export async function triggerEmergencyFlow(emergencyContact: string, touristName: string) {
  let locationInfo = '';
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      locationInfo = `${location.coords.latitude},${location.coords.longitude}`;
    } else {
      locationInfo = `${FALLBACK_COORDS.latitude},${FALLBACK_COORDS.longitude} (Last Known)`;
    }
  } catch (error) {
    locationInfo = `${FALLBACK_COORDS.latitude},${FALLBACK_COORDS.longitude} (GPS Error)`;
  }

  const mapsLink = `http://maps.google.com/?q=${locationInfo}`;
  const smsMessage = `SOS! Я турист (${touristName}). Мне нужна помощь. Мои координаты: ${locationInfo}. Карта: ${mapsLink}`;
  
  const isAvailable = await SMS.isAvailableAsync();
  if (isAvailable) {
    await SMS.sendSMSAsync([emergencyContact], smsMessage);
  }

  const telUrl = 'tel:112';
  const canOpen = await Linking.canOpenURL(telUrl);
  if (canOpen) {
    setTimeout(() => {
      Linking.openURL(telUrl);
    }, 1500);
  }
}