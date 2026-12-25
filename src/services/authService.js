import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

import { DEALER_STATUS, USER_ROLES } from '../constants/app';
import { normalizePhone } from '../utils/validators';
import { auth, db, isFirebaseConfigured } from './firebase';

function ensureConfigured() {
  if (!isFirebaseConfigured || !auth || !db) {
    throw new Error(
      'Firebase is not configured yet. Add your Firebase keys to .env and restart Expo.'
    );
  }
}

export function getAuthErrorMessage(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact PureWave support.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    case 'permission-denied':
      return 'Access denied by database security rules. Please contact support.';
    default:
      return error?.message || 'Something went wrong. Please try again.';
  }
}

function generateReferralCode(name, uid) {
  const prefix = (name || 'CAL')
    .replace(/[^a-zA-Z]/g, '')
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, 'X');
  const suffix = (uid || '').slice(0, 4).toUpperCase();
  return `${prefix}${suffix}`;
}

export async function fetchUserProfile(uid) {
  ensureConfigured();
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

export async function fetchDealerProfile(uid) {
  ensureConfigured();
  const snap = await getDoc(doc(db, 'dealers', uid));
  return snap.exists() ? snap.data() : null;
}

export async function registerCustomerAccount({ name, email, phone, password }) {
  ensureConfigured();
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  const cleanPhone = normalizePhone(phone);

  const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  const { user } = credential;

  try {
    await updateProfile(user, { displayName: cleanName });

    const batch = writeBatch(db);
    const userPayload = {
      uid: user.uid,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      role: USER_ROLES.CUSTOMER,
      dealerStatus: null,
      referralCode: generateReferralCode(cleanName, user.uid),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const customerPayload = {
      uid: user.uid,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      savedAddresses: [],
      referralCode: userPayload.referralCode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    batch.set(doc(db, 'users', user.uid), userPayload);
    batch.set(doc(db, 'customers', user.uid), customerPayload);
    await batch.commit();

    return { user, profile: userPayload };
  } catch (error) {
    try {
      await deleteUser(user);
    } catch {
    }
    throw error;
  }
}

export async function registerDealerAccount({
  name,
  email,
  phone,
  password,
  businessName,
  businessAddress,
  city,
  state,
  gstNumber = '',
}) {
  ensureConfigured();
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  const cleanPhone = normalizePhone(phone);
  const cleanBusiness = businessName.trim();
  const cleanAddress = businessAddress.trim();
  const cleanCity = city.trim();
  const cleanState = state.trim();
  const cleanGst = gstNumber.trim().toUpperCase();

  const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  const { user } = credential;

  try {
    await updateProfile(user, { displayName: cleanName });

    const batch = writeBatch(db);
    const userPayload = {
      uid: user.uid,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      role: USER_ROLES.DEALER,
      dealerStatus: DEALER_STATUS.PENDING,
      businessName: cleanBusiness,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const dealerPayload = {
      uid: user.uid,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      businessName: cleanBusiness,
      businessAddress: cleanAddress,
      city: cleanCity,
      state: cleanState,
      gstNumber: cleanGst,
      dealerStatus: DEALER_STATUS.PENDING,
      rejectionReason: '',
      reviewedBy: null,
      reviewedAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    batch.set(doc(db, 'users', user.uid), userPayload);
    batch.set(doc(db, 'dealers', user.uid), dealerPayload);
    await batch.commit();

    return { user, profile: userPayload, dealerProfile: dealerPayload };
  } catch (error) {
    try {
      await deleteUser(user);
    } catch {
    }
    throw error;
  }
}

export async function loginWithEmail({ email, password, expectedPortal }) {
  ensureConfigured();
  const cleanEmail = email.trim().toLowerCase();
  const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
  const { user } = credential;

  const profile = await fetchUserProfile(user.uid);
  if (!profile) {
    await signOut(auth);
    throw new Error(
      'Account profile not found in Firestore. Please register again or contact support.'
    );
  }

  if (
    expectedPortal === USER_ROLES.DEALER &&
    profile.role !== USER_ROLES.DEALER &&
    profile.role !== USER_ROLES.ADMIN
  ) {
    await signOut(auth);
    throw new Error(
      'This email is registered as a Customer account. Please use Customer Login.'
    );
  }

  if (
    expectedPortal === USER_ROLES.CUSTOMER &&
    profile.role === USER_ROLES.DEALER
  ) {
    await signOut(auth);
    throw new Error(
      'This email is registered as a Dealer account. Please use Dealer Login.'
    );
  }

  return { user, profile };
}

export async function logoutAccount() {
  if (!auth) {
    return;
  }
  await signOut(auth);
}

export async function sendPasswordReset(email) {
  ensureConfigured();
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export async function updateUserProfileFields(uid, role, fields) {
  ensureConfigured();
  const batch = writeBatch(db);
  const safeUserUpdate = {
    name: fields.name.trim(),
    phone: normalizePhone(fields.phone),
    updatedAt: serverTimestamp(),
  };
  batch.update(doc(db, 'users', uid), safeUserUpdate);

  if (role === USER_ROLES.CUSTOMER) {
    batch.update(doc(db, 'customers', uid), safeUserUpdate);
  } else if (role === USER_ROLES.DEALER) {
    batch.update(doc(db, 'dealers', uid), {
      ...safeUserUpdate,
      ...(fields.businessName ? { businessName: fields.businessName.trim() } : {}),
      ...(fields.businessAddress
        ? { businessAddress: fields.businessAddress.trim() }
        : {}),
      ...(fields.city ? { city: fields.city.trim() } : {}),
      ...(fields.state ? { state: fields.state.trim() } : {}),
      ...(typeof fields.gstNumber === 'string'
        ? { gstNumber: fields.gstNumber.trim().toUpperCase() }
        : {}),
    });
  }

  await batch.commit();
  if (auth.currentUser) {
    await updateProfile(auth.currentUser, { displayName: fields.name.trim() });
  }
}

export function subscribeToUserProfile(uid, onNext, onError) {
  ensureConfigured();
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      onNext(snap.exists() ? snap.data() : null);
    },
    (error) => {
      if (onError) {
        onError(error);
      }
    }
  );
}

export function subscribeToDealerProfile(uid, onNext, onError) {
  ensureConfigured();
  return onSnapshot(
    doc(db, 'dealers', uid),
    (snap) => {
      onNext(snap.exists() ? snap.data() : null);
    },
    (error) => {
      if (onError) {
        onError(error);
      }
    }
  );
}

export async function refreshDealerDocument(uid) {
  ensureConfigured();
  const [userProfile, dealerProfile] = await Promise.all([
    fetchUserProfile(uid),
    fetchDealerProfile(uid),
  ]);
  return { userProfile, dealerProfile };
}

export async function savePushToken(uid, fcmToken) {
  if (!isFirebaseConfigured || !db || !uid || !fcmToken) {
    return;
  }
  await updateDoc(doc(db, 'users', uid), {
    fcmToken,
    updatedAt: serverTimestamp(),
  });
}
