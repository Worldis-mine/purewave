import { onAuthStateChanged } from 'firebase/auth';
import { createContext, useCallback, useEffect, useMemo, useState } from 'react';

import { DEALER_STATUS, USER_ROLES } from '../constants/app';
import {
  getAuthErrorMessage,
  loginWithEmail,
  logoutAccount,
  refreshDealerDocument,
  registerCustomerAccount,
  registerDealerAccount,
  sendPasswordReset,
  subscribeToDealerProfile,
  subscribeToUserProfile,
  updateUserProfileFields,
} from '../services/authService';
import { auth, isFirebaseConfigured, missingFirebaseKeys } from '../services/firebase';
import { registerForPushNotifications } from '../services/pushService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [dealerProfile, setDealerProfile] = useState(null);
  const [isInitializing, setIsInitializing] = useState(
    () => isFirebaseConfigured && Boolean(auth)
  );
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      return undefined;
    }

    let unsubscribeProfile = null;
    let unsubscribeDealer = null;

    const cleanupProfileListeners = () => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }
      if (unsubscribeDealer) {
        unsubscribeDealer();
        unsubscribeDealer = null;
      }
    };

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      cleanupProfileListeners();
      setUser(firebaseUser);

      if (!firebaseUser) {
        setProfile(null);
        setDealerProfile(null);
        setIsInitializing(false);
        return;
      }

      setIsInitializing(true);
      unsubscribeProfile = subscribeToUserProfile(
        firebaseUser.uid,
        (nextProfile) => {
          setProfile(nextProfile);
          setIsInitializing(false);

          if (nextProfile) {
            registerForPushNotifications(firebaseUser.uid).catch(() => {});
          }

          if (nextProfile?.role === USER_ROLES.DEALER) {
            if (!unsubscribeDealer) {
              unsubscribeDealer = subscribeToDealerProfile(
                firebaseUser.uid,
                (nextDealer) => setDealerProfile(nextDealer),
                (error) => setAuthError(getAuthErrorMessage(error))
              );
            }
          } else {
            if (unsubscribeDealer) {
              unsubscribeDealer();
              unsubscribeDealer = null;
            }
            setDealerProfile(null);
          }
        },
        (error) => {
          setAuthError(getAuthErrorMessage(error));
          setIsInitializing(false);
        }
      );
    });

    return () => {
      cleanupProfileListeners();
      unsubscribeAuth();
    };
  }, []);

  const clearAuthError = useCallback(() => setAuthError(''), []);

  const registerCustomer = useCallback(async (payload) => {
    setAuthError('');
    try {
      const result = await registerCustomerAccount(payload);
      setProfile(result.profile);
      return result;
    } catch (error) {
      const message = getAuthErrorMessage(error);
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const registerDealer = useCallback(async (payload) => {
    setAuthError('');
    try {
      const result = await registerDealerAccount(payload);
      setProfile(result.profile);
      setDealerProfile(result.dealerProfile);
      return result;
    } catch (error) {
      const message = getAuthErrorMessage(error);
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const login = useCallback(async (payload) => {
    setAuthError('');
    try {
      const result = await loginWithEmail(payload);
      setProfile(result.profile);
      return result;
    } catch (error) {
      const message = getAuthErrorMessage(error);
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError('');
    await logoutAccount();
    setProfile(null);
    setDealerProfile(null);
  }, []);

  const resetPassword = useCallback(async (email) => {
    setAuthError('');
    try {
      await sendPasswordReset(email);
    } catch (error) {
      const message = getAuthErrorMessage(error);
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const updateProfileDetails = useCallback(
    async (fields) => {
      if (!user || !profile) {
        throw new Error('You must be signed in to update your profile.');
      }
      setAuthError('');
      try {
        await updateUserProfileFields(user.uid, profile.role, fields);
      } catch (error) {
        const message = getAuthErrorMessage(error);
        setAuthError(message);
        throw new Error(message);
      }
    },
    [user, profile]
  );

  const refreshStatus = useCallback(async () => {
    if (!user) {
      return;
    }
    const { userProfile, dealerProfile: nextDealer } = await refreshDealerDocument(
      user.uid
    );
    if (userProfile) {
      setProfile(userProfile);
    }
    if (nextDealer) {
      setDealerProfile(nextDealer);
    }
  }, [user]);

  const role = profile?.role || null;
  const dealerStatus =
    role === USER_ROLES.DEALER
      ? dealerProfile?.dealerStatus || profile?.dealerStatus || DEALER_STATUS.PENDING
      : null;

  const value = useMemo(
    () => ({
      user,
      profile,
      dealerProfile,
      role,
      dealerStatus,
      isAuthenticated: Boolean(user && profile),
      isCustomer: role === USER_ROLES.CUSTOMER,
      isDealer: role === USER_ROLES.DEALER,
      isApprovedDealer:
        role === USER_ROLES.DEALER && dealerStatus === DEALER_STATUS.APPROVED,
      isPendingDealer:
        role === USER_ROLES.DEALER && dealerStatus === DEALER_STATUS.PENDING,
      isRejectedDealer:
        role === USER_ROLES.DEALER && dealerStatus === DEALER_STATUS.REJECTED,
      isAdmin: role === USER_ROLES.ADMIN,
      isInitializing,
      isConfigured: isFirebaseConfigured,
      missingKeys: missingFirebaseKeys,
      authError,
      clearAuthError,
      registerCustomer,
      registerDealer,
      login,
      logout,
      resetPassword,
      updateProfileDetails,
      refreshStatus,
    }),
    [
      user,
      profile,
      dealerProfile,
      role,
      dealerStatus,
      isInitializing,
      authError,
      clearAuthError,
      registerCustomer,
      registerDealer,
      login,
      logout,
      resetPassword,
      updateProfileDetails,
      refreshStatus,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
