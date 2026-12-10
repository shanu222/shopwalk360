import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { User } from '../types';
import { GoogleSignInButton } from './GoogleSignIn';

/** Sign in or create an account (Google or email) before sending a product. Dark style for the entrance. */
export const SellerSignIn: React.FC<{ onSignedIn: (u: User) => void }> = ({ onSignedIn }) => {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [f, setF] = useState({ full_name: '', phone: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [google, setGoogle] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const r = await fetch(mode === 'in' ? '/api/auth/login' : '/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mode === 'in' ? { email: f.email, password: f.password } : f),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) setError(d.error || 'Sign-in failed. Please try again.');
      else onSignedIn(d.user);
    } catch {
      setError('We couldn’t reach the store. Please check your connection and try again.');
    } finally { setBusy(false); }
  };

  const field = 'mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-white/35 focus:border-[#c8a96a] focus:outline-none';
  const label = 'block text-xs font-semibold text-white/70';

  return (
    <div className="mx-auto max-w-sm px-5 py-8">
      <h3 className="text-center text-lg font-bold">Sign in to sell your product</h3>
      <p className="mt-1 text-center text-sm text-white/55">So we can keep you updated about your product and its orders.</p>
      <div className="mt-6"><GoogleSignInButton theme="filled_black" onSuccess={onSignedIn} onError={setError} onAvailable={setGoogle} /></div>
      {google ? <div className="my-5 flex items-center gap-3 text-xs text-white/40"><span className="h-px flex-1 bg-white/10" />or with email<span className="h-px flex-1 bg-white/10" /></div> : <div className="h-2" />}
      <div className="mb-4 flex rounded-xl bg-white/5 p-1 text-xs font-semibold">
        {(['in', 'up'] as const).map((m) => (
          <button key={m} type="button" onClick={() => { setMode(m); setError(''); }} className={`flex-1 rounded-lg py-2 transition ${mode === m ? 'bg-[#c8a96a] text-[#16120d]' : 'text-white/60'}`}>
            {m === 'in' ? 'Sign in' : 'Create account'}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-3">
        {mode === 'up' && (
          <>
            <label className={label}>Full name<input required value={f.full_name} onChange={(e) => set('full_name', e.target.value)} autoComplete="name" className={field} /></label>
            <label className={label}>Phone / WhatsApp<input value={f.phone} onChange={(e) => set('phone', e.target.value)} type="tel" autoComplete="tel" className={field} /></label>
          </>
        )}
        <label className={label}>Email<input required type="email" value={f.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" className={field} /></label>
        <label className={label}>Password<input required type="password" minLength={mode === 'up' ? 8 : undefined} value={f.password} onChange={(e) => set('password', e.target.value)} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} className={field} /></label>
        {error && <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>}
        <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#c8a96a] py-3 text-sm font-bold text-[#16120d] hover:bg-[#d8bb80] disabled:opacity-60">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}{mode === 'in' ? 'Sign in' : 'Create account'}
        </button>
      </form>
    </div>
  );
};
