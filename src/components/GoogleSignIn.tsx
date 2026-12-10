import React, { useEffect, useRef, useState } from 'react';
import type { User } from '../types';

declare global {
  interface Window { google?: any }
}

let scriptPromise: Promise<void> | null = null;
const loadScript = () =>
  (scriptPromise ||= new Promise<void>((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { scriptPromise = null; reject(new Error('load')); };
    document.head.appendChild(s);
  }));

let configPromise: Promise<string> | null = null;
const loadClientId = () =>
  (configPromise ||= fetch('/api/auth/config').then((r) => r.json()).then((d) => d.googleClientId || '').catch(() => ''));

/** Google's own "Sign in with Google" button. Renders nothing if Google sign-in isn't set up on the server. */
export const GoogleSignInButton: React.FC<{ onSuccess: (user: User) => void; onError: (msg: string) => void; theme?: 'filled_black' | 'outline'; onAvailable?: (ok: boolean) => void }> = ({ onSuccess, onError, theme = 'outline', onAvailable }) => {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState<boolean | null>(null);
  const cb = useRef({ onSuccess, onError });
  cb.current = { onSuccess, onError };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const clientId = await loadClientId();
      if (!clientId) { if (!cancelled) setReady(false); return; }
      try { await loadScript(); } catch { if (!cancelled) setReady(false); return; }
      if (cancelled || !box.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (resp: { credential?: string }) => {
          try {
            const r = await fetch('/api/auth/google', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential: resp.credential }) });
            const d = await r.json().catch(() => ({}));
            if (!r.ok) cb.current.onError(d.error || 'Google sign-in failed. Please try again.');
            else cb.current.onSuccess(d.user);
          } catch {
            cb.current.onError('We couldn’t reach the store. Please check your connection and try again.');
          }
        },
      });
      const width = Math.min(400, Math.max(220, box.current.offsetWidth || 320));
      window.google.accounts.id.renderButton(box.current, { theme, size: 'large', text: 'continue_with', shape: 'pill', width });
      setReady(true);
    })();
    return () => { cancelled = true; };
  }, [theme]);

  useEffect(() => { if (ready !== null) onAvailable?.(ready); }, [ready, onAvailable]);
  if (ready === false) return null;
  return <div ref={box} className="flex min-h-[44px] w-full justify-center" />;
};
