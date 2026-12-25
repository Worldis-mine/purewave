import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { auth, db, isFirebaseConfigured } from '../lib/firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setLoading(false);
      return undefined;
    }

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      try {
        const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
        const data = snap.exists() ? snap.data() : null;
        if (!data || data.role !== 'admin') {
          await signOut(auth);
          setUser(null);
          setProfile(null);
          setAuthError(
            'Access denied. Only authorized PureWave Admin accounts can access this panel.'
          );
          setLoading(false);
          return;
        }
        setUser(firebaseUser);
        setProfile(data);
        setAuthError('');
      } catch (err) {
        setAuthError(err?.message || 'Unable to verify admin privileges.');
        setUser(null);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, []);

  const login = useCallback(async (email, password) => {
    if (!auth || !db) {
      throw new Error('Firebase is not configured. Check admin/.env.');
    }
    setAuthError('');
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const snap = await getDoc(doc(db, 'users', cred.user.uid));
    const data = snap.exists() ? snap.data() : null;
    if (!data || data.role !== 'admin') {
      await signOut(auth);
      throw new Error(
        'Access denied. This account does not have role "admin" in Firestore.'
      );
    }
    setUser(cred.user);
    setProfile(data);
  }, []);

  const logout = useCallback(async () => {
    if (auth) await signOut(auth);
    setUser(null);
    setProfile(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      profile,
      isAdmin: Boolean(user && profile?.role === 'admin'),
      isConfigured: isFirebaseConfigured,
      loading,
      authError,
      login,
      logout,
    }),
    [user, profile, loading, authError, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
