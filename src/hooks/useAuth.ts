import { useState, useEffect } from 'react';
import { auth, db } from '../lib/firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { User } from '../types';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubUser: () => void;
    let unsubAdmin: () => void;

    const unsubscribe = onAuthStateChanged(auth, (authUser) => {
      if (unsubUser) unsubUser();
      if (unsubAdmin) unsubAdmin();

      if (authUser) {
         let userData: any = {
             id: authUser.uid,
             email: authUser.email || '',
             name: authUser.displayName || '',
             currency: 'NGN',
             walletBalance: 0,
             createdAt: Date.now(),
             role: authUser.email === 'komla04@gmail.com' ? 'admin' : 'user'
         };

         const updateState = () => {
             setUser({ ...userData } as User);
             setLoading(false);
         };

         // Listen to user doc for balance, role, and other data
         unsubUser = onSnapshot(doc(db, 'users', authUser.uid), (userDoc) => {
            if (userDoc.exists()) {
               userData = { id: authUser.uid, ...userDoc.data() };
               if (userData.email === 'komla04@gmail.com' && userData.role !== 'admin') {
                  userData.role = 'admin';
               }
            }
            updateState();
         });

      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      if (unsubUser) unsubUser();
      if (unsubAdmin) unsubAdmin();
    };
  }, []);

  return { user, firebaseUser: auth.currentUser, loading };
}
