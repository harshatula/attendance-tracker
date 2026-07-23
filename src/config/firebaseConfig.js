import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeFirestore } from "firebase/firestore";
import { getAnalytics, isSupported } from "firebase/analytics";
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';

// Your exact web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCjFJ34I20X2kr1c9jjrX3LZ-vimpU8Xew",
  authDomain: "attendance-d2e4f.firebaseapp.com",
  projectId: "attendance-d2e4f",
  storageBucket: "attendance-d2e4f.firebasestorage.app",
  messagingSenderId: "759608196625",
  appId: "1:759608196625:web:5e9bcf3eacff7aef01fbb0",
  measurementId: "G-FCX9J8SFK2"
};

// 👇 THE FIX: Prevent duplicate app initialization during Fast Refresh
let app;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

// Export Auth so your context can use it
export const auth = initializeAuth(app);

// 👇 THE MASTER FIX FOR ANDROID EMULATORS (Bypasses the WebSocket block)
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});

// Safely initialize analytics only if the device supports it
isSupported().then((supported) => {
  if (supported) {
    const analytics = getAnalytics(app);
  }
}).catch(console.error);