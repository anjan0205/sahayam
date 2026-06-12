import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, setDoc } from 'firebase/firestore';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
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
const db = getFirestore(app);
const auth = getAuth(app);

async function registerAll() {
  console.log('Fetching users from Firestore...');
  const usersSnap = await getDocs(collection(db, 'users'));
  const volunteers = [];
  
  usersSnap.forEach(docSnap => {
    const data = docSnap.data();
    if (data.role === 'volunteer' && data.email) {
      volunteers.push(data);
    }
  });

  console.log(`Found ${volunteers.length} volunteer(s) in Firestore.`);

  for (const vol of volunteers) {
    const defaultPassword = 'Password123';
    console.log(`Registering ${vol.name} (${vol.email}) with default password "${defaultPassword}"...`);
    let uid = null;
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, vol.email, defaultPassword);
      uid = userCredential.user.uid;
      console.log(`Successfully registered ${vol.name} in Auth! UID: ${uid}`);
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        console.log(`Volunteer ${vol.name} (${vol.email}) is already registered. Attempting to sign in to retrieve UID...`);
        try {
          const userCredential = await signInWithEmailAndPassword(auth, vol.email, defaultPassword);
          uid = userCredential.user.uid;
          console.log(`Successfully retrieved UID from sign in: ${uid}`);
        } catch (signInErr) {
          console.error(`Failed to sign in to volunteer account ${vol.email}:`, signInErr.message);
        }
      } else {
        console.error(`Error registering ${vol.name}:`, err.message);
      }
    }

    if (uid && uid !== vol.uid) {
      console.log(`Migrating Firestore document from ${vol.uid} to ${uid}...`);
      try {
        // Copy user document
        await setDoc(doc(db, 'users', uid), {
          ...vol,
          uid: uid
        });
        
        // Copy volunteer document if it exists
        const volSnap = await getDocs(collection(db, 'volunteers'));
        let volData = null;
        volSnap.forEach(d => {
          if (d.id === vol.uid) volData = d.data();
        });
        
        if (volData) {
          await setDoc(doc(db, 'volunteers', uid), {
            ...volData,
            uid: uid
          });
        }
        console.log(`Migration completed for ${vol.name}.`);
      } catch (migrationErr) {
        console.error(`Failed to migrate Firestore documents for ${vol.name}:`, migrationErr.message);
      }
    }
  }
}

registerAll().then(() => {
  console.log('Sync process completed.');
  process.exit(0);
}).catch(err => {
  console.error('Sync process failed:', err);
  process.exit(1);
});
