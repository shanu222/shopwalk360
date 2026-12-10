import React, { useEffect, useState } from 'react';
import { Check, Loader2, Store, X } from 'lucide-react';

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
      if (!r.ok) { setError(data.error || 'Could not send your product. Please try again.'); setState('idle'); return; }
      setState('done');
    } catch {
      setError('Could not send your product. Check your connection and try again.');
      setState('idle');
    }
  };

  const field = 'mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-white/35 focus:border-[#c8a96a] focus:outline-none';
  const label = 'block text-xs font-semibold text-white/70';
  const choice = (on: boolean) => `flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition ${on ? 'border-[#c8a96a] bg-[#c8a96a]/15 text-[#f3dca6]' : 'border-white/15 text-white/70 hover:border-white/30'}`;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="sell-title">
      <div className="relative max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-[#c8a96a]/25 bg-[#15120e] text-white shadow-2xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-white/10 bg-[#15120e]/95 px-5 py-4 backdrop-blur sm:px-7">
          <div>
            <h2 id="sell-title" className="text-xl font-extrabold tracking-tight">Sell your product on ShopWalk 360</h2>
            <p className="mt-1 text-sm text-white/60">Tell us about your product. Our team reviews every offer and contacts you within a few working days.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-2 text-white/60 hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button>
        </div>

        {state === 'done' ? (
          <div className="px-5 py-12 text-center sm:px-7">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300"><Check className="h-7 w-7" /></span>
            <h3 className="mt-4 text-lg font-bold">Thank you, we've received your product</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-white/60">We'll review the details and get back to you by phone or email. If it's a good fit for the store, we'll discuss pricing, stock and delivery with you.</p>
            <div className="mt-6 flex justify-center gap-3">
              <button onClick={() => { setF(EMPTY); setState('idle'); }} className="rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold hover:bg-white/5">Send another product</button>
              <button onClick={onClose} className="rounded-full bg-[#c8a96a] px-5 py-2.5 text-sm font-bold text-[#16120d] hover:bg-[#d8bb80]">Done</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-6 px-5 py-6 sm:px-7">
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
                <label className={label}>Email *<input required type="email" value={f.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" className={field} /></label>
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

            <div className="flex flex-col-reverse items-stretch gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-white/45">We only use these details to contact you about this product.</p>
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
