import { getAnalytics, isSupported } from "firebase/analytics";
import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAMlRDb3kE3yMR6peMZnMpNRJfqQwjGjT0",
  authDomain: "karenina-s-studio.firebaseapp.com",
  projectId: "karenina-s-studio",
  storageBucket: "karenina-s-studio.firebasestorage.app",
  messagingSenderId: "757340931017",
  appId: "1:757340931017:web:3f19dbf36716ff4ed85e18",
  measurementId: "G-NT7YZZ0PCX",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let analytics;

export async function getFirebaseAnalytics() {
  if (typeof window === "undefined") return null;
  if (analytics) return analytics;

  const supported = await isSupported();
  if (!supported) return null;

  analytics = getAnalytics(app);
  return analytics;
}

export { app, auth, db };
