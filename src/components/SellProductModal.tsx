import React, { useEffect, useState } from 'react';
import { Check, Loader2, LogOut, Store, X } from 'lucide-react';
import type { User } from '../types';
import { SellerSignIn } from './SellerSignIn';

const CATEGORIES = ['Fashion & clothing', 'Shoes & bags', 'Watches & jewellery', 'Beauty & personal care', 'Electronics & gadgets', 'Home & kitchen', 'Sports & fitness', 'Kids & toys', 'Food & grocery', 'Other'];

const EMPTY = {
  seller_type: 'Individual', seller_name: '', business_name: '', phone: '', email: '', city: '',
  product_name: '', category: CATEGORIES[0], brand: '', price: '', quantity: '', condition: 'New', description: '', photos_link: '', website: '',
};

/** "Sell your product": anyone can offer a product to ShopWalk 360. The admin gets an email. */
export const SellProductModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [f, setF] = useState(EMPTY);
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');
  const set = (k: keyof typeof EMPTY, v: string) => setF((p) => ({ ...p, [k]: v }));
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [mine, setMine] = useState<{ id: string; product_name: string; price: number; status: string }[]>([]);

  useEffect(() => {
    fetch('/api/auth/me').then((r) => r.json()).then((d) => setUser(d.user || null)).catch(() => setUser(null));
  }, []);
  useEffect(() => {
    if (!user) return;
    setF((p) => ({ ...p, seller_name: p.seller_name || user.full_name || '', phone: p.phone || user.phone || '', email: user.email }));
    fetch('/api/sell-offers/mine').then((r) => (r.ok ? r.json() : { offers: [] })).then((d) => setMine(d.offers || [])).catch(() => {});
  }, [user, state]);
  const signOut = async () => { await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {}); setUser(null); setF(EMPTY); setMine([]); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('busy');
    setError('');
    try {
      const r = await fetch('/api/sell-offers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
      const data = await r.json().catch(() => ({}));
      if (r.status === 401) { setUser(null); setState('idle'); return; } // sign-in expired: show the sign-in screen, the form stays filled
      if (!r.ok) { setError(data.error || 'Could not send your product. Please try again.'); setState('idle'); return; }
      setState('done');
    } catch {
      setError('Could not send your product. Check your connection and try again.');
      setState('idle');
    }
  };

  const field = 'mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-base text-white placeholder-white/35 sm:text-sm focus:border-[#c8a96a] focus:outline-none';
  const label = 'block text-xs font-semibold text-white/70';
  const choice = (on: boolean) => `flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition ${on ? 'border-[#c8a96a] bg-[#c8a96a]/15 text-[#f3dca6]' : 'border-white/15 text-white/70 hover:border-white/30'}`;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center overflow-hidden overscroll-contain bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="sell-title">
      <div className="relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-t-3xl border border-[#c8a96a]/25 bg-[#15120e] text-white shadow-2xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-white/10 bg-[#15120e]/95 px-4 py-3 backdrop-blur sm:gap-4 sm:px-7 sm:py-4">
          <div className="min-w-0">
            <h2 id="sell-title" className="text-lg font-extrabold leading-tight tracking-tight sm:text-xl">Sell your product on ShopWalk 360</h2>
            <p className="mt-1 text-xs text-white/60 sm:text-sm">Tell us about your product. Our team reviews every offer and contacts you within a few working days.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="shrink-0 rounded-full p-2 text-white/60 hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button>
        </div>

        {user === undefined ? (
          <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-white/50" /></div>
        ) : user === null ? (
          <SellerSignIn onSignedIn={(u) => setUser(u)} />
        ) : state === 'done' ? (
          <div className="px-4 py-12 text-center sm:px-7">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300"><Check className="h-7 w-7" /></span>
            <h3 className="mt-4 text-lg font-bold">Thank you, we've received your product</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-white/60">We've emailed a confirmation to {user?.email}. We'll review the details and contact you, and you'll get an email when your product is accepted and when it's placed in the store.</p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button onClick={() => { setF(EMPTY); setState('idle'); }} className="rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold hover:bg-white/5">Send another product</button>
              <button onClick={onClose} className="rounded-full bg-[#c8a96a] px-5 py-2.5 text-sm font-bold text-[#16120d] hover:bg-[#d8bb80]">Done</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-6 px-4 pt-5 sm:px-7 sm:pt-6">
            <div className="flex items-center justify-between gap-3 rounded-xl bg-white/5 px-4 py-3 text-sm">
              <span className="min-w-0 truncate text-white/70">Signed in as <b className="text-white">{user.email}</b></span>
              <button type="button" onClick={signOut} className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-white/60 hover:text-white"><LogOut className="h-3.5 w-3.5" /> Sign out</button>
            </div>
            {mine.length > 0 && (
              <div className="rounded-xl border border-white/10 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-[#e2c88f]">Your products</p>
                <ul className="mt-2 divide-y divide-white/5 text-sm">
                  {mine.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="min-w-0 truncate">{m.product_name} <span className="text-white/45">· PKR {Number(m.price).toLocaleString('en-PK')}</span></span>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${m.status === 'Listed' ? 'bg-emerald-400/15 text-emerald-300' : m.status === 'Rejected' ? 'bg-white/10 text-white/50' : m.status === 'Accepted' ? 'bg-[#c8a96a]/20 text-[#f3dca6]' : 'bg-sky-400/15 text-sky-200'}`}>
                        {m.status === 'Listed' ? 'Live in store' : m.status === 'New' || m.status === 'Contacted' ? 'Under review' : m.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <input type="text" name="website" value={f.website} onChange={(e) => set('website', e.target.value)} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden />

            <fieldset className="space-y-3">
              <legend className="text-sm font-bold text-[#e2c88f]">About you</legend>
              <div className="flex gap-2" role="radiogroup" aria-label="Selling as">
                {['Individual', 'Business'].map((t) => (
                  <button type="button" key={t} role="radio" aria-checked={f.seller_type === t} onClick={() => set('seller_type', t)} className={choice(f.seller_type === t)}>
                    {t === 'Individual' ? 'Individual' : 'Business / brand'}
                  </button>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={label}>Your name *<input required value={f.seller_name} onChange={(e) => set('seller_name', e.target.value)} autoComplete="name" className={field} /></label>
                {f.seller_type === 'Business' && (
                  <label className={label}>Business or brand name<input value={f.business_name} onChange={(e) => set('business_name', e.target.value)} autoComplete="organization" className={field} /></label>
                )}
                <label className={label}>Phone / WhatsApp *<input required type="tel" value={f.phone} onChange={(e) => set('phone', e.target.value)} placeholder="03xx xxxxxxx" autoComplete="tel" className={field} /></label>
                <label className={label}>Email<input readOnly value={f.email} className={`${field} opacity-60`} /></label>
                <label className={label}>City *<input required value={f.city} onChange={(e) => set('city', e.target.value)} autoComplete="address-level2" className={field} /></label>
              </div>
            </fieldset>

            <fieldset className="space-y-3">
              <legend className="text-sm font-bold text-[#e2c88f]">Your product</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={`${label} sm:col-span-2`}>Product name *<input required value={f.product_name} onChange={(e) => set('product_name', e.target.value)} placeholder="e.g. Handmade leather wallet" className={field} /></label>
                <label className={label}>Category *
                  <select value={f.category} onChange={(e) => set('category', e.target.value)} className={`${field} [&>option]:bg-[#15120e]`}>
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label className={label}>Brand<input value={f.brand} onChange={(e) => set('brand', e.target.value)} placeholder="If any" className={field} /></label>
                <label className={label}>Your price per piece (PKR) *<input required inputMode="numeric" value={f.price} onChange={(e) => set('price', e.target.value.replace(/[^0-9]/g, ''))} placeholder="e.g. 2500" className={field} /></label>
                <label className={label}>Quantity available *<input required inputMode="numeric" value={f.quantity} onChange={(e) => set('quantity', e.target.value.replace(/[^0-9]/g, ''))} placeholder="e.g. 50" className={field} /></label>
              </div>
              <div className="flex gap-2" role="radiogroup" aria-label="Condition">
                {['New', 'Used'].map((c) => (
                  <button type="button" key={c} role="radio" aria-checked={f.condition === c} onClick={() => set('condition', c)} className={choice(f.condition === c)}>{c}</button>
                ))}
              </div>
              <label className={label}>Description *
                <textarea required rows={4} value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="Material, size or colours, what makes it good, delivery time…" className={field} />
              </label>
              <label className={label}>Photos link
                <input value={f.photos_link} onChange={(e) => set('photos_link', e.target.value)} placeholder="Google Drive, Instagram or website link (optional)" className={field} />
              </label>
            </fieldset>

            {error && <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</p>}

            <div className="sticky bottom-0 -mx-4 flex flex-col-reverse items-stretch gap-2 border-t border-white/10 bg-[#15120e]/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:-mx-7 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-7 sm:pb-6 sm:pt-5">
              <p className="text-center text-[11px] text-white/45 sm:text-left sm:text-xs">We only use these details to contact you about this product.</p>
              <button type="submit" disabled={state === 'busy'} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#c8a96a] px-6 py-3 text-sm font-bold text-[#16120d] transition hover:bg-[#d8bb80] disabled:opacity-60">
                {state === 'busy' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Store className="h-4 w-4" />} Send product details
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
