import { getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: 'AIzaSyDhWZjFatz1npnqnpkXcsZOZ1x3t6Vm5WU',
  authDomain: 'salem-kz.firebaseapp.com',
  projectId: 'salem-kz',
  storageBucket: 'salem-kz.firebasestorage.app',
  messagingSenderId: '526959762482',
  appId: '1:526959762482:web:16266e5e2c25cc8dfc302b',
  measurementId: 'G-X01LMV6D6K',
};

const app = getApps()[0] ?? initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
