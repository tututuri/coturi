import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getFirestore, doc, getDocFromServer, Firestore } from 'firebase/firestore';
import { getAuth, Auth } from 'firebase/auth';
import { getStorage, FirebaseStorage } from 'firebase/storage';

// Try to use environment variables first (for SaaS / templates)
let localConfigRaw = localStorage.getItem('saas_firebase_config');
let localConfig = null;
if (localConfigRaw) {
  try {
    localConfig = JSON.parse(localConfigRaw);
  } catch(e) {}
}

let firebaseConfig: any = localConfig || {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export let isFirebaseConfigured = !!firebaseConfig.apiKey;

let app: FirebaseApp | undefined;
let db: Firestore;
let auth: Auth;
let storage: FirebaseStorage;

// For AI Studio environment we will load the config using glob to prevent build errors when missing
let AIStudioConfig: any = null;
try {
  const configs = import.meta.glob('../../firebase-applet-config.json', { eager: true });
  const configPath = '../../firebase-applet-config.json';
  if (configs[configPath]) {
    AIStudioConfig = (configs[configPath] as any).default || configs[configPath];
  }
} catch (e) {}

const isAIStudio = window.location.hostname.includes('run.app') || window.location.hostname === 'localhost';

if (!isFirebaseConfigured && AIStudioConfig && AIStudioConfig.apiKey && isAIStudio) {
  firebaseConfig = AIStudioConfig;
  isFirebaseConfigured = true;
}

if (isFirebaseConfigured) {
  app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
  db = getFirestore(app, firebaseConfig.firestoreDatabaseId || undefined);
  auth = getAuth(app);
  storage = getStorage(app);
} else {
  // Mock implementations for the setup wizard so the app doesn't crash before checking isFirebaseConfigured
  app = undefined;
  db = {} as Firestore;
  auth = {} as Auth;
  storage = {} as FirebaseStorage;
}

export { app, db, auth, storage };


export async function testConnection() {
  if (!isFirebaseConfigured) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if(error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
testConnection();

export default app;
