import React, { useEffect, useState } from 'react';
import { Loader2, MailCheck } from 'lucide-react';
import type { User } from '../types';
import { confirmEmailAndSignIn, resendConfirmation, sendPasswordReset, signInAvailable, signInWithEmail, signInWithGoogle, signUpWithEmail } from '../lib/firebaseAuth';

const GoogleG = () => (
  <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

/** Sign in / create account with Google or email (Firebase), with email confirmation and password reset. */
export const AuthPanel: React.FC<{ tone?: 'dark' | 'light'; title?: string; subtitle?: string; onSignedIn: (u: User) => void }> = ({ tone = 'light', title, subtitle, onSignedIn }) => {
  const dark = tone === 'dark';
  const [view, setView] = useState<'in' | 'up' | 'verify' | 'reset' | 'resetSent'>('in');
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '' });
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [hasFirebase, setHasFirebase] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => { signInAvailable().then(setHasFirebase); }, []);

  const run = async (kind: string, fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(kind); setError(''); setInfo('');
    try { await fn(); } catch (e: any) { if (e?.message) setError(e.message); } finally { setBusy(''); }
  };
  const done = (r: User | 'verify' | null) => {
    if (r === 'verify') setView('verify');
    else if (r) onSignedIn(r);
  };

  const field = dark
    ? 'mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-base sm:text-sm text-white placeholder-white/35 focus:border-[#c8a96a] focus:outline-none'
    : 'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-[#b08d4f] focus:outline-none';
  const label = `block text-xs font-semibold ${dark ? 'text-white/70' : 'text-slate-700'}`;
  const muted = dark ? 'text-white/55' : 'text-slate-500';
  const primary = `flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold transition disabled:opacity-60 ${dark ? 'bg-[#c8a96a] text-[#16120d] hover:bg-[#d8bb80]' : 'bg-slate-900 text-white hover:bg-[#8a6a2f]'}`;
  const link = `text-xs font-semibold ${dark ? 'text-[#e2c88f] hover:text-[#f3dca6]' : 'text-[#8a6a2f] hover:underline'}`;
  const spin = <Loader2 className="h-4 w-4 animate-spin" />;
  const errorBox = error && <p className={`rounded-xl border px-3 py-2 text-xs ${dark ? 'border-rose-400/30 bg-rose-500/10 text-rose-200' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>{error}</p>;
  const infoBox = info && <p className={`rounded-xl border px-3 py-2 text-xs ${dark ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-100' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>{info}</p>;

  if (view === 'verify') {
    return (
      <div className="mx-auto max-w-sm space-y-4 py-4 text-center">
        <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${dark ? 'bg-[#c8a96a]/15 text-[#e2c88f]' : 'bg-[#faf6ec] text-[#8a6a2f]'}`}><MailCheck className="h-7 w-7" /></span>
        <h3 className={`text-lg font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>Confirm your email</h3>
        <p className={`text-sm ${muted}`}>We've sent a link to <b className={dark ? 'text-white' : 'text-slate-900'}>{f.email}</b>. Open it, then come back and tap the button below. Check Spam if you don't see it.</p>
        {errorBox}{infoBox}
        <button className={primary} disabled={!!busy} onClick={() => run('check', async () => {
          const u = await confirmEmailAndSignIn();
          if (u) onSignedIn(u); else setError("We haven't seen the confirmation yet. Open the link in the email, then try again.");
        })}>{busy === 'check' && spin}I've confirmed my email</button>
        <div className="flex justify-between">
          <button type="button" className={link} onClick={() => run('resend', async () => { await resendConfirmation(); setInfo('We sent a new link.'); })}>Send the link again</button>
          <button type="button" className={link} onClick={() => { setView('in'); setError(''); setInfo(''); }}>Use another email</button>
        </div>
      </div>
    );
  }

  if (view === 'reset' || view === 'resetSent') {
    return (
      <div className="mx-auto max-w-sm space-y-4 py-4">
        <h3 className={`text-lg font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>Reset your password</h3>
        {view === 'resetSent' ? (
          <p className={`text-sm ${muted}`}>If an account exists for {f.email}, you'll get an email with a link to choose a new password.</p>
        ) : (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run('reset', async () => { await sendPasswordReset(f.email); setView('resetSent'); }); }}>
            <p className={`text-sm ${muted}`}>Enter your email and we'll send you a reset link.</p>
            <label className={label}>Email<input required type="email" value={f.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" className={field} /></label>
            {errorBox}
            <button className={primary} disabled={!!busy}>{busy === 'reset' && spin}Send reset link</button>
          </form>
        )}
        <button type="button" className={link} onClick={() => { setView('in'); setError(''); }}>Back to sign in</button>
      </div>
    );
  }

  const signup = view === 'up';
  return (
    <div className="mx-auto max-w-sm py-2">
      {title && <h3 className={`text-center text-lg font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>{title}</h3>}
      {subtitle && <p className={`mt-1 text-center text-sm ${muted}`}>{subtitle}</p>}
      {hasFirebase && (
        <>
          <button type="button" disabled={!!busy} onClick={() => run('google', async () => done(await signInWithGoogle()))}
            className={`mt-5 flex w-full items-center justify-center gap-3 rounded-full border py-3 text-sm font-semibold transition disabled:opacity-60 ${dark ? 'border-white/20 bg-white text-slate-900 hover:bg-white/90' : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'}`}>
            {busy === 'google' ? spin : <GoogleG />} Continue with Google
          </button>
          <div className={`my-5 flex items-center gap-3 text-xs ${dark ? 'text-white/40' : 'text-slate-400'}`}><span className={`h-px flex-1 ${dark ? 'bg-white/10' : 'bg-slate-200'}`} />or with email<span className={`h-px flex-1 ${dark ? 'bg-white/10' : 'bg-slate-200'}`} /></div>
        </>
      )}
      <div className={`mb-4 flex rounded-xl p-1 text-xs font-semibold ${dark ? 'bg-white/5' : 'bg-slate-100'} ${hasFirebase ? '' : 'mt-5'}`}>
        {(['in', 'up'] as const).map((m) => (
          <button key={m} type="button" onClick={() => { setView(m); setError(''); }}
            className={`flex-1 rounded-lg py-2 transition ${view === m ? (dark ? 'bg-[#c8a96a] text-[#16120d]' : 'bg-white text-slate-900 shadow-sm') : dark ? 'text-white/60' : 'text-slate-500'}`}>
            {m === 'in' ? 'Sign in' : 'Create account'}
          </button>
        ))}
      </div>
      <form className="space-y-3" onSubmit={(e) => {
        e.preventDefault();
        run('email', async () => done(signup ? await signUpWithEmail(f.name.trim(), f.email.trim(), f.password, f.phone.trim()) : await signInWithEmail(f.email.trim(), f.password)));
      }}>
        {signup && (
          <>
            <label className={label}>Full name<input required value={f.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" className={field} /></label>
            <label className={label}>Phone / WhatsApp<input type="tel" value={f.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" placeholder="03xx xxxxxxx" className={field} /></label>
          </>
        )}
        <label className={label}>Email<input required type="email" value={f.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" className={field} /></label>
        <label className={label}>Password<input required type="password" minLength={signup ? 8 : undefined} value={f.password} onChange={(e) => set('password', e.target.value)} autoComplete={signup ? 'new-password' : 'current-password'} className={field} /></label>
        {!signup && hasFirebase && <div className="text-right"><button type="button" className={link} onClick={() => { setView('reset'); setError(''); }}>Forgot password?</button></div>}
        {errorBox}
        <button className={primary} disabled={!!busy}>{busy === 'email' && spin}{signup ? 'Create account' : 'Sign in'}</button>
        {signup && hasFirebase && <p className={`text-center text-[11px] ${muted}`}>We'll email you a link to confirm your address.</p>}
      </form>
    </div>
  );
};
