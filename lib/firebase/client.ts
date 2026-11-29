// ADMIN ONLY. Imported by app/login and app/admin/** (through components/admin/*), never by public pages,
// so the Firebase SDK stays out of the public bundles.
import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

type Clients = { app: FirebaseApp; auth: Auth; db: Firestore };
let clients: Clients | null = null;

/** Lazily initialised (only in the browser, on first use). */
export function firebase(): Clients {
  if (clients) return clients;
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
  const app = getApps().length ? getApp() : initializeApp(config);
  clients = { app, auth: getAuth(app), db: getFirestore(app) };
  return clients;
}
