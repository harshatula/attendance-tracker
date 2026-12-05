import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeAuth, getReactNativePersistence, getAuth } from 'firebase/auth';
import { initializeFirestore } from "firebase/firestore";
import { getAnalytics, isSupported } from "firebase/analytics";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: "AIzaSyCjFJ34I20X2kr1c9jjrX3LZ-vimpU8Xew",
  authDomain: "attendance-d2e4f.firebaseapp.com",
  projectId: "attendance-d2e4f",
  storageBucket: "attendance-d2e4f.firebasestorage.app",
  messagingSenderId: "759608196625",
  appId: "1:759608196625:web:5e9bcf3eacff7aef01fbb0",
  measurementId: "G-FCX9J8SFK2"
};

let app;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

let auth;
try {
  if (Platform.OS === 'web') {
    auth = getAuth(app);
  } else {
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage)
    });
  }
} catch (error) {
  auth = getAuth(app); // fallback if already initialized during Fast Refresh
}

export { auth };

// 👇 THE MASTER FIX FOR ANDROID EMULATORS (Bypasses the WebSocket block)
let db;
if (Platform.OS === 'android') {
  db = initializeFirestore(app, {
    experimentalForceLongPolling: true,
  });
} else {
  db = initializeFirestore(app, {});
}
export { db };

// Safely initialize analytics only if the device supports it
isSupported().then((supported) => {
  if (supported) {
    const analytics = getAnalytics(app);
  }
}).catch(console.error);