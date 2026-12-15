import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  MediaType,
  WatchlistRecord,
  WatchProgressRecord,
} from '../types/media';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const SAFE_OPT_ID_REGEX = /^[a-zA-Z0-9_-]*$/;

function sanitizeBoundedString(value: string, maxLen: number, fallback: string): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(result.user);
  return result.user;
}

export async function signOutViewer(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserProfile(user: User): Promise<void> {
  if (!SAFE_ID_REGEX.test(user.uid)) {
    throw new Error('Invalid user identifier.');
  }
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  const displayName = sanitizeBoundedString(user.displayName || 'Viewer', 100, 'Viewer');
  const email = sanitizeBoundedString(user.email || 'viewer@timemovies.app', 254, 'viewer@timemovies.app');
  const photoURL = user.photoURL ? user.photoURL.slice(0, 500) : '';

  try {
    const existingSnap = await getDoc(userRef);
    if (!existingSnap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) {
        payload.photoURL = photoURL;
      }
      await setDoc(userRef, payload);
    } else {
      const existingData = existingSnap.data();
      const needsUpdate =
        existingData.displayName !== displayName ||
        existingData.email !== email ||
        (photoURL && existingData.photoURL !== photoURL);
      if (needsUpdate) {
        const updatePayload: Record<string, unknown> = {
          uid: user.uid,
          displayName,
          email,
          createdAt: existingData.createdAt,
          updatedAt: serverTimestamp(),
        };
        if (photoURL) {
          updatePayload.photoURL = photoURL;
        }
        await setDoc(userRef, updatePayload);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribeWatchlist(
  uid: string,
  onData: (items: WatchlistRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/watchlist`;
  const q = query(
    collection(db, 'users', uid, 'watchlist'),
    where('userId', '==', uid),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const records: WatchlistRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const addedAtMs =
          typeof data.addedAt?.toMillis === 'function' ? data.addedAt.toMillis() : Date.now();
        return {
          titleId: String(data.titleId || docSnap.id),
          title: String(data.title || ''),
          mediaType: (data.mediaType === 'series' ? 'series' : 'movie') as MediaType,
          addedAtMs,
        };
      });
      records.sort((a, b) => b.addedAtMs - a.addedAtMs);
      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeWatchProgress(
  uid: string,
  onData: (items: WatchProgressRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/watchProgress`;
  const q = query(
    collection(db, 'users', uid, 'watchProgress'),
    where('userId', '==', uid),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const records: WatchProgressRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const updatedAtMs =
          typeof data.updatedAt?.toMillis === 'function' ? data.updatedAt.toMillis() : Date.now();
        return {
          titleId: String(data.titleId || docSnap.id),
          episodeId: String(data.episodeId || ''),
          progressSeconds: Number(data.progressSeconds || 0),
          durationSeconds: Number(data.durationSeconds || 0),
          completed: Boolean(data.completed),
          updatedAtMs,
        };
      });
      records.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function addToWatchlist(
  uid: string,
  titleId: string,
  title: string,
  mediaType: MediaType
): Promise<void> {
  if (!SAFE_ID_REGEX.test(uid) || !SAFE_ID_REGEX.test(titleId) || titleId.length > 64) {
    throw new Error('Invalid identifier for watchlist item.');
  }
  const path = `users/${uid}/watchlist/${titleId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'watchlist', titleId), {
      userId: uid,
      titleId,
      title: sanitizeBoundedString(title, 160, 'Untitled'),
      mediaType,
      addedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeFromWatchlist(uid: string, titleId: string): Promise<void> {
  if (!SAFE_ID_REGEX.test(uid) || !SAFE_ID_REGEX.test(titleId) || titleId.length > 64) {
    throw new Error('Invalid identifier for watchlist removal.');
  }
  const path = `users/${uid}/watchlist/${titleId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'watchlist', titleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertWatchProgress(
  uid: string,
  titleId: string,
  episodeId: string,
  progressSeconds: number,
  durationSeconds: number,
  completed: boolean
): Promise<void> {
  if (
    !SAFE_ID_REGEX.test(uid) ||
    !SAFE_ID_REGEX.test(titleId) ||
    titleId.length > 64 ||
    !SAFE_OPT_ID_REGEX.test(episodeId) ||
    episodeId.length > 64
  ) {
    throw new Error('Invalid identifier for watch progress.');
  }
  const clampedDuration = Math.max(0, Math.min(86400, Math.round(durationSeconds * 10) / 10));
  const rawProgress = Math.max(0, Math.min(86400, Math.round(progressSeconds * 10) / 10));
  const clampedProgress =
    clampedDuration > 0 ? Math.min(rawProgress, clampedDuration) : rawProgress;

  const path = `users/${uid}/watchProgress/${titleId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'watchProgress', titleId), {
      userId: uid,
      titleId,
      episodeId,
      progressSeconds: clampedProgress,
      durationSeconds: clampedDuration,
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteWatchProgress(uid: string, titleId: string): Promise<void> {
  if (!SAFE_ID_REGEX.test(uid) || !SAFE_ID_REGEX.test(titleId) || titleId.length > 64) {
    throw new Error('Invalid identifier for watch progress removal.');
  }
  const path = `users/${uid}/watchProgress/${titleId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'watchProgress', titleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchWatchlistOnce(uid: string): Promise<WatchlistRecord[]> {
  const path = `users/${uid}/watchlist`;
  try {
    const q = query(
      collection(db, 'users', uid, 'watchlist'),
      where('userId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        titleId: String(d.titleId || docSnap.id),
        title: String(d.title || ''),
        mediaType: (d.mediaType === 'series' ? 'series' : 'movie') as MediaType,
        addedAtMs: typeof d.addedAt?.toMillis === 'function' ? d.addedAt.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchWatchProgressOnce(uid: string): Promise<WatchProgressRecord[]> {
  const path = `users/${uid}/watchProgress`;
  try {
    const q = query(
      collection(db, 'users', uid, 'watchProgress'),
      where('userId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        titleId: String(d.titleId || docSnap.id),
        episodeId: String(d.episodeId || ''),
        progressSeconds: Number(d.progressSeconds || 0),
        durationSeconds: Number(d.durationSeconds || 0),
        completed: Boolean(d.completed),
        updatedAtMs: typeof d.updatedAt?.toMillis === 'function' ? d.updatedAt.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
