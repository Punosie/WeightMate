import { createContext, use, useEffect, useMemo, useState } from "react";
import { createApi } from "./api.js";

const env = import.meta.env;
const HINT = "wm.signedIn";
const EMULATOR = env.VITE_AUTH_EMULATOR;

/** True when this browser signed in before, so public pages can offer "Open the app" without loading Firebase. */
export const wasSignedIn = () => { try { return localStorage.getItem(HINT) === "1"; } catch { return false; } };
const remember = (on) => { try { if (on) localStorage.setItem(HINT, "1"); else localStorage.removeItem(HINT); } catch { /* storage is blocked */ } };

let loading;
/** Firebase is only needed to sign in, so it stays out of the landing page's first download. */
export const loadAuth = () => (loading ??= Promise.all([import("firebase/app"), import("firebase/auth")]).then(([{ initializeApp }, module]) => {
  const auth = module.getAuth(initializeApp({ apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_AUTH_DOMAIN, projectId: env.VITE_PROJECT_ID, appId: env.VITE_APP_ID }));
  if (EMULATOR) module.connectAuthEmulator(auth, EMULATOR, { disableWarnings: true });
  return { ...module, auth };
}));

const MESSAGES = {
  "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups for this site and try again.",
  "auth/network-request-failed": "You seem to be offline. Connect to the internet and try again.",
  "auth/unauthorized-domain": "Sign-in is not allowed from this address. Open weightmate.vercel.app instead.",
};

/** Resolves to true once signed in, false when the person closed the window. */
export const signIn = async () => {
  const { auth, GoogleAuthProvider, signInWithPopup, signInWithCredential } = await loadAuth();
  try {
    if (EMULATOR) {
      // Local development and tests: pick the person with localStorage "wm.testUser"
      const email = localStorage.getItem("wm.testUser") ?? "dev@example.com";
      await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: true, name: email.split("@")[0] })));
    } else {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithPopup(auth, provider);
    }
    remember(true);
    return true;
  } catch (error) {
    if (error.code === "auth/popup-closed-by-user" || error.code === "auth/cancelled-popup-request") return false;
    throw new Error(MESSAGES[error.code] ?? "Google sign-in did not finish. Please try again.", { cause: error });
  }
};

export const clearCache = () => { try { Object.keys(localStorage).filter((k) => k.startsWith("wm.cache.")).forEach((k) => localStorage.removeItem(k)); } catch { /* storage is blocked */ } };

export const signOut = async () => {
  remember(false);
  clearCache();
  const { auth, signOut: leave } = await loadAuth();
  await leave(auth);
};

const Session = createContext(null);
export const useSession = () => use(Session);

/** Wraps the pages that need to know who is signed in. */
export function SessionProvider({ children }) {
  const [person, setPerson] = useState(undefined);
  useEffect(() => {
    let stop;
    let gone = false;
    loadAuth().then(({ auth, onAuthStateChanged }) => {
      if (gone) return;
      stop = onAuthStateChanged(auth, (user) => {
        remember(Boolean(user));
        setPerson(user ? { uid: user.uid, name: user.displayName ?? "", email: user.email } : null);
      });
    }).catch(() => setPerson(null));
    return () => { gone = true; stop?.(); };
  }, []);
  const value = useMemo(() => ({
    person,
    api: createApi(async () => (await loadAuth()).auth.currentUser?.getIdToken()),
  }), [person]);
  return <Session value={value}>{children}</Session>;
}
