import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../.env') });

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function checkUID() {
  const email = 'anjanpanga2006@gmail.com';
  const password = 'Password123';
  
  console.log(`Signing in as ${email}...`);
  const credential = await signInWithEmailAndPassword(auth, email, password);
  const uid = credential.user.uid;
  console.log(`Success! Firebase Auth UID is: ${uid}`);
  
  const userDocRef = doc(db, 'users', uid);
  const userSnap = await getDoc(userDocRef);
  
  if (userSnap.exists()) {
    console.log(`✔ User document exists at users/${uid}:`, userSnap.data());
  } else {
    console.log(`❌ User document DOES NOT EXIST at users/${uid}`);
  }
}

checkUID().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
