// Firebase initialization for SmartLab.
// NOTE: These web config values identify your Firebase project; they are not
// secrets. Access is protected by Firebase Auth + the rules in firestore.rules.
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  initializeAuth,
  getAuth,
  browserSessionPersistence,
  inMemoryPersistence,
} from "firebase/auth";
import { getFirestore, initializeFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAnalytics, isSupported } from "firebase/analytics";

export const firebaseConfig = {
  apiKey: "AIzaSyASBJYSjozbF40JPbmQOroYhVGUtc5F-Pk",
  authDomain: "smartlab-aaea9.firebaseapp.com",
  projectId: "smartlab-aaea9",
  storageBucket: "smartlab-aaea9.firebasestorage.app",
  messagingSenderId: "746109669206",
  appId: "1:746109669206:web:dd30939f2273aa7f4c10f7",
  measurementId: "G-S02G4XQVZC",
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Cleanup legacy cross-tab storage from previous browserLocalPersistence
// so that each browser tab operates with its own isolated session.
if (typeof window !== "undefined") {
  try {
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith("firebase:authUser") || key.startsWith("firebase:host:")) {
        localStorage.removeItem(key);
      }
    });
  } catch (e) {}

  if (window.indexedDB && window.indexedDB.deleteDatabase) {
    try {
      window.indexedDB.deleteDatabase("firebaseLocalStorageDb");
    } catch (e) {}
  }
}

// Multi-Account, Multi-Role per-tab authentication:
// Use browserSessionPersistence so that auth state is stored in window.sessionStorage,
// isolating each browser tab to its own independent user session.
function createAuth() {
  try {
    return initializeAuth(app, {
      persistence: [browserSessionPersistence, inMemoryPersistence],
    });
  } catch (e) {
    return getAuth(app);
  }
}

export const auth = createAuth();
export const storage = getStorage(app);

// Auto-detect long polling helps on school/corporate networks whose proxies
// break Firestore's default streaming transport. initializeFirestore can only
// run once per app (e.g. it throws on hot reload), so fall back to getFirestore.
function createFirestore() {
  try {
    return initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
  } catch (e) {
    return getFirestore(app);
  }
}
export const db = createFirestore();

// Analytics only works in a real browser. isSupported() keeps it from crashing
// in non-browser environments (native, SSR, blocked cookies, etc).
export let analytics = null;
if (typeof window !== "undefined" && typeof document !== "undefined") {
  isSupported()
    .then((ok) => { if (ok) analytics = getAnalytics(app); })
    .catch(() => {});
}
