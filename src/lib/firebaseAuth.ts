/**
 * Customer and seller sign-in with Firebase (Google or email). Firebase is loaded only when a sign-in
 * screen opens, using the settings from Admin → Settings → Customer sign-in.
 */
import type { User } from '../types';

type Cfg = { apiKey: string; authDomain: string; projectId: string; appId?: string };

let cfgPromise: Promise<Cfg | null> | null = null;
export const firebaseConfig = () =>
  (cfgPromise ||= fetch('/api/auth/config').then((r) => r.json()).then((d) => d.firebase || null).catch(() => { cfgPromise = null; return null; }));

let authPromise: Promise<{ auth: any; m: typeof import('firebase/auth') } | null> | null = null;
async function getAuth() {
  return (authPromise ||= (async () => {
    const cfg = await firebaseConfig();
    if (!cfg) return null;
    const [{ initializeApp, getApps }, m] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
    const app = getApps()[0] || initializeApp(cfg);
    const auth = m.getAuth(app);
    return { auth, m };
  })());
}

export class AuthError extends Error {
  constructor(message: string, public code = '') { super(message); }
}

const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/wrong-password': 'Email or password is incorrect.',
  'auth/user-not-found': 'Email or password is incorrect.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/email-already-in-use': 'An account with this email already exists. Please sign in.',
  'auth/weak-password': 'Please choose a password with at least 8 characters.',
  'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
  'auth/network-request-failed': 'We couldn’t connect. Please check your internet and try again.',
  'auth/popup-closed-by-user': '',
  'auth/cancelled-popup-request': '',
  'auth/unauthorized-domain': 'Google sign-in isn’t available on this address yet. Please use email.',
  'auth/account-exists-with-different-credential': 'This email already uses a different sign-in method.',
};
const fail = (e: any): never => {
  const code = e?.code || '';
  throw new AuthError(code in MESSAGES ? MESSAGES[code] : e instanceof AuthError ? e.message : 'Sign-in failed. Please try again.', code);
};

/** Exchanges the Firebase sign-in for a store session (token is stored by the fetch wrapper). */
async function exchange(fbUser: any, extra: { name?: string; phone?: string } = {}): Promise<User> {
  const idToken = await fbUser.getIdToken(true);
  const r = await fetch('/api/auth/firebase', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken, ...extra }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new AuthError(d.error || 'Sign-in failed. Please try again.', d.code || '');
  return d.user;
}

export async function signInAvailable() { return !!(await firebaseConfig()); }

export async function signInWithGoogle(): Promise<User | null> {
  const fb = await getAuth();
  if (!fb) throw new AuthError('Sign-in is not set up yet.');
  try {
    const res = await fb.m.signInWithPopup(fb.auth, new fb.m.GoogleAuthProvider());
    return await exchange(res.user);
  } catch (e: any) {
    if (e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request') return null;
    return fail(e);
  }
}

/** Email sign-in. Returns 'verify' when the email still has to be confirmed. Falls back to older store accounts. */
export async function signInWithEmail(email: string, password: string): Promise<User | 'verify'> {
  const fb = await getAuth();
  if (fb) {
    try {
      const res = await fb.m.signInWithEmailAndPassword(fb.auth, email, password);
      if (!res.user.emailVerified) {
        await fb.m.sendEmailVerification(res.user).catch(() => {});
        return 'verify';
      }
      return await exchange(res.user);
    } catch (e: any) {
      const code = e?.code || '';
      if (code !== 'auth/invalid-credential' && code !== 'auth/user-not-found' && code !== 'auth/wrong-password') fail(e);
    }
  }
  // Accounts created before Firebase sign-in.
  const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new AuthError(r.status === 401 ? MESSAGES['auth/invalid-credential'] : d.error || 'Sign-in failed. Please try again.');
  return d.user;
}

/** Creates the account and sends the confirmation email. */
export async function signUpWithEmail(name: string, email: string, password: string, phone: string): Promise<User | 'verify'> {
  const fb = await getAuth();
  if (!fb) {
    const r = await fetch('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ full_name: name, email, password, phone }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new AuthError(d.error || 'Could not create your account.');
    return d.user;
  }
  try {
    const res = await fb.m.createUserWithEmailAndPassword(fb.auth, email, password);
    await fb.m.updateProfile(res.user, { displayName: name }).catch(() => {});
    pending = { name, phone };
    await fb.m.sendEmailVerification(res.user);
    return 'verify';
  } catch (e) {
    return fail(e);
  }
}

let pending: { name?: string; phone?: string } = {};

/** After the person clicks the link in the email. Returns the user, or null if not confirmed yet. */
export async function confirmEmailAndSignIn(): Promise<User | null> {
  const fb = await getAuth();
  const u = fb?.auth.currentUser;
  if (!u) throw new AuthError('Please sign in again.');
  await u.reload();
  if (!fb!.auth.currentUser?.emailVerified) return null;
  return exchange(fb!.auth.currentUser, pending);
}

export async function resendConfirmation() {
  const fb = await getAuth();
  const u = fb?.auth.currentUser;
  if (!u) throw new AuthError('Please sign in again.');
  try { await fb!.m.sendEmailVerification(u); } catch (e) { fail(e); }
}

export async function sendPasswordReset(email: string) {
  const fb = await getAuth();
  if (!fb) throw new AuthError('Password reset is not available yet. Please contact us.');
  try { await fb.m.sendPasswordResetEmail(fb.auth, email); } catch (e: any) { if (e?.code !== 'auth/user-not-found') fail(e); }
}

export async function signOutEverywhere() {
  const fb = await getAuth().catch(() => null);
  if (fb) await fb.m.signOut(fb.auth).catch(() => {});
}
