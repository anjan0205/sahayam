import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  onAuthStateChanged,
  signOut,
  signInAnonymously,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/firebase';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize and listen to Firebase Auth changes
  useEffect(() => {
    let userUnsub = () => {};

    // Check if user is already onboarded locally
    const savedUid = localStorage.getItem('sahayam_uid');
    const savedPhone = localStorage.getItem('sahayam_phoneNumber');

    const authUnsub = onAuthStateChanged(auth, async (user) => {
      userUnsub();
      
      if (user) {
        setCurrentUser(user);
        
        // Start listening to the user's document in Firestore
        userUnsub = onSnapshot(
          doc(db, 'users', user.uid),
          async (snap) => {
            if (snap.exists()) {
              setUserData(snap.data());
              setLoading(false);
            } else {
              // If the user document was deleted from Firestore but exists locally, re-sync it
              const localName = localStorage.getItem('sahayam_name') || '';
              const localPhone = localStorage.getItem('sahayam_phoneNumber') || '';
              const localRole = localStorage.getItem('sahayam_role') || 'member';
              const localAddress = localStorage.getItem('sahayam_address') || '';
              const localLat = localStorage.getItem('sahayam_latitude');
              const localLon = localStorage.getItem('sahayam_longitude');

              if (localPhone) {
                const profile = {
                  uid: user.uid,
                  name: localName,
                  phone: localPhone,
                  role: localRole,
                  address: localAddress,
                  latitude: localLat ? parseFloat(localLat) : null,
                  longitude: localLon ? parseFloat(localLon) : null,
                  createdAt: new Date(),
                };

                await setDoc(doc(db, 'users', user.uid), profile);
                
                if (localRole === 'volunteer') {
                  await setDoc(doc(db, 'volunteers', user.uid), {
                    uid: user.uid,
                    name: localName,
                    area: localAddress.split(',')[0] || 'Local Area',
                    isAvailable: true,
                    rating: 5.0,
                    totalRatings: 0,
                    activeTaskId: null,
                  });
                }
                setUserData(profile);
              } else {
                setUserData(null);
              }
              setLoading(false);
            }
          },
          () => {
            setUserData(null);
            setLoading(false);
          }
        );
      } else {
        // If there is no active Firebase user, check if we should trigger anonymous sign-in
        if (savedUid && savedPhone && !savedUid.startsWith('local_')) {
          try {
            await signInAnonymously(auth);
          } catch (err) {
            console.warn("Silent anonymous sign-in failed:", err);
            setLoading(false);
          }
        } else {
          setCurrentUser(null);
          setUserData(null);
          setLoading(false);
        }
      }
    });

    return () => {
      authUnsub();
      userUnsub();
    };
  }, []);

  // Save the onboarding data locally and push to Firestore
  const onboardUser = async ({ name, phoneNumber, role, address, latitude, longitude }) => {
    setLoading(true);
    let uid = `local_${Date.now()}`;
    
    try {
      // 1. Sign in anonymously to Firebase
      const credential = await signInAnonymously(auth);
      uid = credential.user.uid;
    } catch (err) {
      console.warn("Firebase Anonymous Auth operation not allowed or failed. Falling back to local ID.", err);
    }

    // 2. Persist profile details in localStorage
    localStorage.setItem('sahayam_uid', uid);
    localStorage.setItem('sahayam_name', name);
    localStorage.setItem('sahayam_phoneNumber', phoneNumber);
    localStorage.setItem('sahayam_role', role);
    localStorage.setItem('sahayam_address', address);
    if (latitude) localStorage.setItem('sahayam_latitude', latitude.toString());
    if (longitude) localStorage.setItem('sahayam_longitude', longitude.toString());

    // 3. Write user details to Firestore
    const profile = {
      uid,
      name: name.trim(),
      phone: phoneNumber.trim(),
      role,
      address,
      latitude: latitude ? parseFloat(latitude) : null,
      longitude: longitude ? parseFloat(longitude) : null,
      createdAt: new Date(),
    };

    try {
      await setDoc(doc(db, 'users', uid), profile);
      
      if (role === 'volunteer') {
        await setDoc(doc(db, 'volunteers', uid), {
          uid,
          name: name.trim(),
          area: address.split(',')[0] || 'Local Area',
          isAvailable: true,
          rating: 5.0,
          totalRatings: 0,
          activeTaskId: null,
        });
      }
    } catch (dbErr) {
      console.error("Failed to write onboarding profile to Firestore:", dbErr);
    }

    // 4. Update local context state
    setCurrentUser(auth.currentUser || { uid, phoneNumber });
    setUserData(profile);
    setLoading(false);
    return uid;
  };

  const logout = async () => {
    setLoading(true);
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Firebase signOut failed:", err);
    }

    // Clear all localStorage keys
    localStorage.removeItem('sahayam_uid');
    localStorage.removeItem('sahayam_name');
    localStorage.removeItem('sahayam_phoneNumber');
    localStorage.removeItem('sahayam_role');
    localStorage.removeItem('sahayam_address');
    localStorage.removeItem('sahayam_latitude');
    localStorage.removeItem('sahayam_longitude');

    setCurrentUser(null);
    setUserData(null);
    setLoading(false);
  };

  const loginWithEmail = async (email, password) => {
    setLoading(true);
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      localStorage.setItem('sahayam_uid', credential.user.uid);
      return credential.user.uid;
    } catch (err) {
      setLoading(false);
      throw err;
    }
  };
  const setupRecaptcha = () => {};
  const loginWithPhone = () => {};
  const refreshUserData = () => {};

  const value = {
    currentUser,
    userData,
    loading,
    onboardUser,
    logout,
    loginWithEmail,
    setupRecaptcha,
    loginWithPhone,
    refreshUserData,
  };

  return (
    <AuthContext.Provider value={value}>
      {loading ? (
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}
