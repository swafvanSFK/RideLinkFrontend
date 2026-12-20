import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import * as FirebaseAuthModule from 'firebase/auth';
import { Platform } from 'react-native';
import { isRunningInExpoGo } from '@/features/location/locationService';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim(),
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim(),
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim(),
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim(),
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim(),
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      firebaseConfig.appId,
  );
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: FirebaseAuthModule.Auth | null = null;
let googleConfigured = false;

function getFirebaseApp(): FirebaseApp {
  if (!isFirebaseConfigured()) {
    throw new Error(
      'Firebase client config is missing. Set EXPO_PUBLIC_FIREBASE_* values in .env.',
    );
  }
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  return cachedApp;
}

export function getFirebaseAuthClient(): FirebaseAuthModule.Auth {
  if (cachedAuth) {
    return cachedAuth;
  }

  const app = getFirebaseApp();
  if (Platform.OS === 'web') {
    cachedAuth = FirebaseAuthModule.getAuth(app);
    return cachedAuth;
  }

  try {
    // React Native entry point exports getReactNativePersistence at runtime
    const getRNPersistence = (
      FirebaseAuthModule as unknown as {
        getReactNativePersistence?: (storage: typeof AsyncStorage) => FirebaseAuthModule.Persistence;
      }
    ).getReactNativePersistence;

    if (typeof getRNPersistence === 'function') {
      cachedAuth = FirebaseAuthModule.initializeAuth(app, {
        persistence: getRNPersistence(AsyncStorage),
      });
    } else {
      cachedAuth = FirebaseAuthModule.getAuth(app);
    }
  } catch {
    // Falls back if Auth was already initialized during Fast Refresh
    cachedAuth = FirebaseAuthModule.getAuth(app);
  }

  return cachedAuth;
}

export async function getFirebaseIdToken(forceRefresh = false): Promise<string | null> {
  if (!isFirebaseConfigured()) {
    return null;
  }
  const user = getFirebaseAuthClient().currentUser;
  if (!user) {
    return null;
  }
  return user.getIdToken(forceRefresh);
}

export interface GoogleFirebaseAuthResult {
  idToken: string;
  firebaseUid: string;
  email: string;
  displayName: string;
  photoUrl: string | null;
}

async function getNativeGoogleSignin() {
  // Dynamically import so Expo Go does not crash when the native module is absent
  const mod = await import('@react-native-google-signin/google-signin');
  return mod.GoogleSignin;
}

export async function signInWithGoogleAndFirebase(): Promise<GoogleFirebaseAuthResult> {
  if (Platform.OS === 'web') {
    const auth = getFirebaseAuthClient();
    const provider = new FirebaseAuthModule.GoogleAuthProvider();
    const credential = await FirebaseAuthModule.signInWithPopup(auth, provider);
    const idToken = await credential.user.getIdToken(true);
    return {
      idToken,
      firebaseUid: credential.user.uid,
      email: credential.user.email ?? '',
      displayName: credential.user.displayName ?? credential.user.email?.split('@')[0] ?? 'Rider',
      photoUrl: credential.user.photoURL,
    };
  }

  if (isRunningInExpoGo()) {
    throw new Error(
      'Native Google Sign-In requires an Expo development build (not Expo Go). Run `eas build --profile development` or use email sign-in while in Expo Go.',
    );
  }

  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
  if (!webClientId) {
    throw new Error(
      'Missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in .env. Copy the Web client ID from Firebase Console -> Authentication -> Sign-in method -> Google -> Web SDK configuration.',
    );
  }

  const GoogleSignin = await getNativeGoogleSignin();
  if (!googleConfigured) {
    GoogleSignin.configure({
      webClientId,
      offlineAccess: false,
    });
    googleConfigured = true;
  }

  if (Platform.OS === 'android') {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  }

  const response = await GoogleSignin.signIn();
  const googleIdToken = response.data?.idToken ?? null;
  if (!googleIdToken) {
    throw new Error('Google Sign-In did not return an ID token. Check your Web client ID and SHA-1 fingerprint.');
  }

  const auth = getFirebaseAuthClient();
  const firebaseCredential = FirebaseAuthModule.GoogleAuthProvider.credential(googleIdToken);
  const userCredential = await FirebaseAuthModule.signInWithCredential(auth, firebaseCredential);
  const idToken = await userCredential.user.getIdToken(true);

  return {
    idToken,
    firebaseUid: userCredential.user.uid,
    email: userCredential.user.email ?? '',
    displayName:
      userCredential.user.displayName ??
      userCredential.user.email?.split('@')[0] ??
      'Rider',
    photoUrl: userCredential.user.photoURL,
  };
}

export function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Console (Security -> Authentication -> Sign-in method -> Email/Password).';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

const FIREBASE_TIMEOUT_MS = 15_000;

function withTimeout<T>(promise: Promise<T>, label: string, ms = FIREBASE_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(
        new Error(
          `${label} timed out. Check your internet connection and verify Firebase Auth config in .env (restart Expo with "npx expo start -c" after editing .env).`,
        ),
      );
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export async function signUpWithEmailAndFirebase(params: {
  email: string;
  password: string;
  displayName: string;
}): Promise<GoogleFirebaseAuthResult> {
  const auth = getFirebaseAuthClient();
  const userCredential = await withTimeout(
    FirebaseAuthModule.createUserWithEmailAndPassword(
      auth,
      params.email.trim(),
      params.password,
    ),
    'Firebase account creation',
  );
  const cleanName = params.displayName.trim();
  await withTimeout(
    FirebaseAuthModule.updateProfile(userCredential.user, {
      displayName: cleanName,
    }),
    'Saving rider name',
  );
  const idToken = await withTimeout(
    userCredential.user.getIdToken(true),
    'Getting auth token',
  );

  return {
    idToken,
    firebaseUid: userCredential.user.uid,
    email: userCredential.user.email ?? params.email.trim().toLowerCase(),
    displayName: cleanName,
    photoUrl: userCredential.user.photoURL,
  };
}

export async function signInWithEmailAndFirebase(params: {
  email: string;
  password: string;
}): Promise<GoogleFirebaseAuthResult> {
  const auth = getFirebaseAuthClient();
  const userCredential = await withTimeout(
    FirebaseAuthModule.signInWithEmailAndPassword(
      auth,
      params.email.trim(),
      params.password,
    ),
    'Firebase sign-in',
  );
  const idToken = await withTimeout(
    userCredential.user.getIdToken(true),
    'Getting auth token',
  );

  return {
    idToken,
    firebaseUid: userCredential.user.uid,
    email: userCredential.user.email ?? params.email.trim().toLowerCase(),
    displayName:
      userCredential.user.displayName ??
      userCredential.user.email?.split('@')[0] ??
      'Rider',
    photoUrl: userCredential.user.photoURL,
  };
}

export async function sendPasswordReset(email: string): Promise<void> {
  const auth = getFirebaseAuthClient();
  await FirebaseAuthModule.sendPasswordResetEmail(auth, email.trim());
}

export async function signOutFromFirebase(): Promise<void> {
  if (Platform.OS !== 'web' && !isRunningInExpoGo()) {
    try {
      const GoogleSignin = await getNativeGoogleSignin();
      await GoogleSignin.signOut();
    } catch {
      // Ignore if user wasn't signed in via Google
    }
  }

  if (isFirebaseConfigured()) {
    try {
      await FirebaseAuthModule.signOut(getFirebaseAuthClient());
    } catch {
      // Ignore sign-out errors
    }
  }
}
