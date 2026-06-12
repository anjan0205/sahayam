import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const getEnv = (key) => {
  // Static lookups for Next.js/Webpack compatibility
  if (key === 'VITE_FIREBASE_API_KEY' && process.env.VITE_FIREBASE_API_KEY) return process.env.VITE_FIREBASE_API_KEY;
  if (key === 'VITE_FIREBASE_AUTH_DOMAIN' && process.env.VITE_FIREBASE_AUTH_DOMAIN) return process.env.VITE_FIREBASE_AUTH_DOMAIN;
  if (key === 'VITE_FIREBASE_PROJECT_ID' && process.env.VITE_FIREBASE_PROJECT_ID) return process.env.VITE_FIREBASE_PROJECT_ID;
  if (key === 'VITE_FIREBASE_STORAGE_BUCKET' && process.env.VITE_FIREBASE_STORAGE_BUCKET) return process.env.VITE_FIREBASE_STORAGE_BUCKET;
  if (key === 'VITE_FIREBASE_MESSAGING_SENDER_ID' && process.env.VITE_FIREBASE_MESSAGING_SENDER_ID) return process.env.VITE_FIREBASE_MESSAGING_SENDER_ID;
  if (key === 'VITE_FIREBASE_APP_ID' && process.env.VITE_FIREBASE_APP_ID) return process.env.VITE_FIREBASE_APP_ID;
  if (key === 'VITE_FIREBASE_VAPID_KEY' && process.env.VITE_FIREBASE_VAPID_KEY) return process.env.VITE_FIREBASE_VAPID_KEY;
  if (key === 'VITE_TWOFACTOR_API_KEY' && process.env.VITE_TWOFACTOR_API_KEY) return process.env.VITE_TWOFACTOR_API_KEY;
  if (key === 'VITE_TWOFACTOR_TEMPLATE_NAME' && process.env.VITE_TWOFACTOR_TEMPLATE_NAME) return process.env.VITE_TWOFACTOR_TEMPLATE_NAME;

  // Dynamic lookups fallback (e.g. for Vite / Node server environments)
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key];
  }
  try {
    const metaEnv = import.meta.env;
    if (metaEnv && metaEnv[key]) {
      return metaEnv[key];
    }
  } catch (e) {}
  return '';
};

const firebaseConfig = {
  apiKey: getEnv('VITE_FIREBASE_API_KEY'),
  authDomain: getEnv('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId: getEnv('VITE_FIREBASE_PROJECT_ID'),
  storageBucket: getEnv('VITE_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: getEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId: getEnv('VITE_FIREBASE_APP_ID')
};

const app = initializeApp(firebaseConfig);
export default app;
export const auth = getAuth(app);
export const db = getFirestore(app);
