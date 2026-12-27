import { getApp, getApps, initializeApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, getRedirectResult, GoogleAuthProvider, onAuthStateChanged,
  signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, runTransaction } from 'firebase/firestore';
import type { Adapter, CloudSave } from './cloud';

export function connect(config: FirebaseOptions) {
  const app = getApps().length ? getApp() : initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  return {
    redirect: () => getRedirectResult(auth),
    observe: (change: (user: typeof auth.currentUser) => void) => onAuthStateChanged(auth, change),
    logout: () => signOut(auth),
    async login() {
      const provider = new GoogleAuthProvider();
      const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)) ||
        matchMedia('(display-mode: standalone)').matches;
      if (!mobile) {
        try { await signInWithPopup(auth, provider); return; }
        catch (error) {
          if ((error as {code?: string}).code !== 'auth/popup-blocked') throw error;
        }
      }
      await signInWithRedirect(auth, provider);
    },
    adapter(uid: string): Adapter {
      const ref = doc(db, 'users', uid, 'saves', 'main');
      return {
        async read() {
          const snap = await getDocFromServer(ref);
          return snap.exists() ? snap.data() as CloudSave : null;
        },
        write: (save, expected) => runTransaction(db, async tx => {
          const snap = await tx.get(ref);
          if (auth.currentUser?.uid !== uid) throw Error();
          if (snap.exists()) {
            if (expected === null || snap.get('saveVersion') !== 3 || snap.get('raw') !== expected)
              return false;
          } else if (expected !== null) return false;
          tx.set(ref, save);
          return true;
        }),
      };
    },
  };
}
