import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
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

async function createAdmin() {
  const email = 'admin@sahayam.com';
  const password = 'Admin@123';

  console.log(`Attempting to register Admin account: ${email}...`);

  let uid;
  try {
    // 1. Create the user in Firebase Auth
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    uid = credential.user.uid;
    console.log(`✔ User successfully created in Firebase Auth with UID: ${uid}`);
  } catch (error) {
    if (error.code === 'auth/email-already-in-use') {
      console.log('⚠ Admin email is already registered in Firebase Auth. Attempting to sign in to fetch UID...');
      try {
        const credential = await signInWithEmailAndPassword(auth, email, password);
        uid = credential.user.uid;
        console.log(`✔ Signed in successfully. Fetched UID: ${uid}`);
      } catch (signInError) {
        console.error('❌ Failed to sign in to existing account. Verify password in Firebase Console.', signInError);
        process.exit(1);
      }
    } else {
      console.error('❌ Failed to create user in Firebase Auth:', error.message);
      process.exit(1);
    }
  }

  // 2. Create the admin document in Firestore under the matching UID
  try {
    const userDocRef = doc(db, 'users', uid);
    await setDoc(userDocRef, {
      uid: uid,
      name: 'Admin User',
      email: email,
      phone: '+919999999999',
      role: 'admin',
      createdAt: new Date(),
    });
    console.log(`✔ Admin profile document successfully created in Firestore (users/${uid}).`);
    console.log('\n🎉 Setup complete! You can now log into the Admin portal using:');
    console.log(`Username: ${email}`);
    console.log(`Password: ${password}`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Failed to write admin document to Firestore:', error.message);
    process.exit(1);
  }
}

createAdmin();
