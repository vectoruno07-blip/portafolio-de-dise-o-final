import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import defaultFirebaseConfig from '../firebase-applet-config.json';

// Support Vercel / custom environment variables with fallback to internal configuration
const cleanEnv = (value: string | undefined, fallback: string): string => {
  if (!value) return fallback;
  const trimmed = value.trim().replace(/^["']|["']$/g, '');
  return trimmed || fallback;
};

const firebaseConfig = {
  projectId: cleanEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID, defaultFirebaseConfig.projectId),
  appId: cleanEnv(import.meta.env.VITE_FIREBASE_APP_ID, defaultFirebaseConfig.appId),
  apiKey: cleanEnv(import.meta.env.VITE_FIREBASE_API_KEY, defaultFirebaseConfig.apiKey),
  authDomain: cleanEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, defaultFirebaseConfig.authDomain),
  storageBucket: cleanEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET, defaultFirebaseConfig.storageBucket),
  messagingSenderId: cleanEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID, defaultFirebaseConfig.messagingSenderId),
};

const app = initializeApp(firebaseConfig);

const rawCustomDbId = cleanEnv(import.meta.env.VITE_FIREBASE_DATABASE_ID, defaultFirebaseConfig.firestoreDatabaseId);
// Ignore accidentally supplied Google Analytics measurement IDs (e.g. G-RZZQJ7WFTN) in VITE_FIREBASE_DATABASE_ID
const isMeasurementId = /^G-[A-Z0-9]+$/i.test(rawCustomDbId) || rawCustomDbId === defaultFirebaseConfig.measurementId;
if (isMeasurementId && import.meta.env.VITE_FIREBASE_DATABASE_ID) {
  console.warn(`Ignorando VITE_FIREBASE_DATABASE_ID inválido ("${rawCustomDbId}"): parece ser un Measurement ID de Analytics, no un ID de base de datos Firestore. Usando "${defaultFirebaseConfig.firestoreDatabaseId || '(default)'}".`);
}
const customDbId = isMeasurementId
  ? (defaultFirebaseConfig.firestoreDatabaseId || '(default)')
  : rawCustomDbId;

// Initialize Firestore with specific database ID if provided, or default instance
export const db = (customDbId && customDbId !== '(default)')
  ? getFirestore(app, customDbId)
  : getFirestore(app);

export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): void {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
}

// Test connection on startup
export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client is offline or network is disconnected.');
    }
  }
}
