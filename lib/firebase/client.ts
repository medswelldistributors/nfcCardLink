// ADMIN ONLY. Imported by app/login and app/admin/** (through components/admin/*), never by public pages,
// so the Firebase SDK stays out of the public bundles.
import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore";

export const IS_EMULATOR = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1";
export const FIREBASE_TARGET: "EMULATOR" | "LIVE" = IS_EMULATOR ? "EMULATOR" : "LIVE";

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
  if (IS_EMULATOR && !config.projectId?.startsWith("demo-")) {
    throw new Error(`Emulator mode refuses project id "${config.projectId}": it must start with "demo-"`);
  }
  const app = getApps().length ? getApp() : initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (IS_EMULATOR) {
    const g = globalThis as { __medswellEmulatorConnected?: boolean };
    if (!g.__medswellEmulatorConnected) {
      connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
      connectFirestoreEmulator(db, "127.0.0.1", 8085);
      g.__medswellEmulatorConnected = true;
    }
  }
  clients = { app, auth, db };
  return clients;
}
