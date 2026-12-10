import React, { useState, useEffect } from 'react';
import { Settings, Save, CheckCircle2, Building2, Truck, Shield, Sparkles } from 'lucide-react';

interface AdminSettingsProps {
  initialSettings: Record<string, string>;
  onSettingsUpdated: (newSettings: Record<string, string>) => void;
}

export const AdminSettings: React.FC<AdminSettingsProps> = ({
  initialSettings,
  onSettingsUpdated,
}) => {
  const [settings, setSettings] = useState<Record<string, string>>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [inquiries, setInquiries] = useState<{ id: string; name: string; email: string; phone: string; topic: string; message: string; created_at: string }[]>([]);

  useEffect(() => {
    fetch('/api/admin/inquiries')
      .then((r) => (r.ok ? r.json() : { inquiries: [] }))
      .then((d) => setInquiries(d.inquiries || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setSettings(initialSettings);
  }, [initialSettings]);

  const handleChange = (key: string, val: string) => {
    setSettings((prev) => ({ ...prev, [key]: val }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });

      if (res.ok) {
        setSuccess(true);
        onSettingsUpdated(settings);
        setTimeout(() => setSuccess(false), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Storefront & Logistics Configuration
          </h1>
          <p className="text-xs text-slate-500">
            Control business branding, Pakistani shipping thresholds, Meezan Bank details, and sourcing weights
          </p>
        </div>
      </div>

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 font-semibold flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Website settings updated successfully! Storefront reflecting changes.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {/* 1. Brand & Contact Information */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-blue-700 font-bold uppercase tracking-wider text-[11px] pb-2 border-b border-slate-100">
            <Sparkles className="w-4 h-4" />
            1. Brand & Contact Identity
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Store Brand Name</label>
              <input
                type="text"
                value={settings.store_name || ''}
                onChange={(e) => handleChange('store_name', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Brand Tagline</label>
              <input
                type="text"
                value={settings.store_tagline || ''}
                onChange={(e) => handleChange('store_tagline', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Support Phone</label>
              <input
                type="text"
                value={settings.contact_phone || ''}
                onChange={(e) => handleChange('contact_phone', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Support WhatsApp</label>
              <input
                type="text"
                value={settings.contact_whatsapp || ''}
                onChange={(e) => handleChange('contact_whatsapp', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Business address
              </label>
              <input
                type="text"
                value={settings.office_address || ''}
                onChange={(e) => handleChange('office_address', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Support email (shown to customers)</label>
              <input type="email" value={settings.contact_email || ''} placeholder="shahnawaz@sustainablesolution360.com" onChange={(e) => handleChange('contact_email', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Notification email (admin only)</label>
              <input type="email" value={settings.notification_email || ''} placeholder="shahnawaz@sustainablesolution360.com" onChange={(e) => handleChange('notification_email', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl" />
              <p className="mt-1 text-[11px] text-slate-500">New orders, customer messages and "Sell your product" offers are emailed here. Save, then use "Send test email".</p>
              <TestEmailButton />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">About us (shown on the About page)</label>
              <textarea rows={3} value={settings.about_text || ''} onChange={(e) => handleChange('about_text', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl" />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Returns policy (shown in FAQs)</label>
              <textarea rows={3} value={settings.returns_policy || ''} onChange={(e) => handleChange('returns_policy', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl" />
            </div>
          </div>
        </div>

        {/* 2. Pakistani Logistics & Free Shipping Thresholds */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-emerald-700 font-bold uppercase tracking-wider text-[11px] pb-2 border-b border-slate-100">
            <Truck className="w-4 h-4" />
            2. Delivery & Logistics Configuration
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Nationwide Free Delivery Threshold (PKR)
              </label>
              <input
                type="number"
                value={settings.free_delivery_threshold || '3500'}
                onChange={(e) => handleChange('free_delivery_threshold', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-emerald-700"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Lahore Local Delivery Rate (PKR)
              </label>
              <input
                type="number"
                value={settings.standard_shipping_rate ? '180' : '180'}
                onChange={(e) => handleChange('standard_shipping_rate', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Nationwide Standard Courier Rate (PKR)
              </label>
              <input
                type="number"
                value={settings.standard_shipping_rate || '220'}
                onChange={(e) => handleChange('standard_shipping_rate', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
              />
            </div>
          </div>
        </div>

        {/* 3. Direct Bank Transfer Bank Details */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-purple-700 font-bold uppercase tracking-wider text-[11px] pb-2 border-b border-slate-100">
            <Building2 className="w-4 h-4" />
            3. Corporate Bank Account Details (for Customer Bank Transfer)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bank Name & Branch</label>
              <input
                type="text"
                value={settings.bank_name || ''}
                onChange={(e) => handleChange('bank_name', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Account Title</label>
              <input
                type="text"
                value={settings.bank_title || ''}
                onChange={(e) => handleChange('bank_title', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Account Number</label>
              <input
                type="text"
                value={settings.bank_account || ''}
                onChange={(e) => handleChange('bank_account', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">IBAN Number</label>
              <input
                type="text"
                value={settings.bank_iban || ''}
                onChange={(e) => handleChange('bank_iban', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono uppercase"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Customer sign-in and emails</h2>
            <p className="mt-1 text-slate-500">Customers and sellers sign in with Google or email through Firebase. Copy these from Firebase console → Project settings → Your apps → Web app (firebaseConfig).</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ['firebase_api_key', 'Firebase apiKey', 'AIza…'],
              ['firebase_auth_domain', 'Firebase authDomain', 'your-project.firebaseapp.com'],
              ['firebase_project_id', 'Firebase projectId', 'your-project'],
              ['firebase_app_id', 'Firebase appId', '1:123…:web:abc…'],
              ['mail_from', 'Emails are sent from', 'ShopWalk 360 <orders@sustainablesolution360.com>'],
              ['site_url', 'Store web address (used in emails)', 'https://www.shopwalk360.com'],
            ].map(([key, labelText, ph]) => (
              <div key={key}>
                <label className="block font-semibold text-slate-700 mb-1">{labelText}</label>
                <input value={settings[key] || ''} placeholder={ph} onChange={(e) => handleChange(key, e.target.value.trim())} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-[11px]" />
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">The sender address must be on a domain verified in your Resend account (RESEND_API_KEY on Railway). Without the Firebase values, customers can still sign in with a store email and password.</p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto px-8 py-3 bg-slate-900 hover:bg-blue-600 disabled:bg-slate-300 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-md"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving Settings...' : 'Save Configuration'}
        </button>
      </form>

      <ProductOffers />

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">Customer inquiries</h2>
        <p className="mt-1 text-xs text-slate-500">Messages sent from the store are emailed to your notification email and kept here.</p>
        {inquiries.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No messages yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {inquiries.map((q) => (
              <li key={q.id} className="py-3 text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold text-slate-900">{q.name} · {q.topic}</span>
                  <span className="text-xs text-slate-400">{q.created_at}</span>
                </div>
                <div className="text-xs text-slate-500">{q.email}{q.phone ? ` · ${q.phone}` : ''}</div>
                <p className="mt-1 whitespace-pre-wrap text-slate-700">{q.message}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

const TestEmailButton: React.FC = () => {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true); setMsg('');
    try {
      const r = await fetch('/api/admin/test-email', { method: 'POST' });
      const d = await r.json().catch(() => ({}));
      setMsg(r.ok ? `Test email sent to ${d.to}. Check the inbox and Spam.` : d.error || 'The test email could not be sent.');
    } catch {
      setMsg('The test email could not be sent.');
    } finally { setBusy(false); }
  };
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <button type="button" onClick={run} disabled={busy} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
        {busy ? 'Sending…' : 'Send test email'}
      </button>
      {msg && <span className="text-[11px] text-slate-600">{msg}</span>}
    </div>
  );
};

type Offer = {
  id: string; seller_name: string; business_name?: string; seller_type: string; email: string; phone: string; city: string;
  product_name: string; category: string; brand?: string; price: number; quantity: number; condition: string; description: string;
  photos_link?: string; status: string; created_at: string;
};
const STATUS_STYLE: Record<string, string> = {
  New: 'bg-blue-50 text-blue-700', Contacted: 'bg-amber-50 text-amber-700', Accepted: 'bg-emerald-50 text-emerald-700', Listed: 'bg-emerald-600 text-white', Rejected: 'bg-slate-100 text-slate-500',
};

/** "Sell your product" offers from visitors. */
const ProductOffers: React.FC = () => {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const load = () => fetch('/api/admin/sell-offers').then((r) => (r.ok ? r.json() : { offers: [] })).then((d) => setOffers(d.offers || [])).catch(() => {});
  useEffect(() => { load(); }, []);
  const [note, setNote] = useState('');
  const setStatus = async (id: string, status: string) => {
    setOffers((o) => o.map((x) => (x.id === id ? { ...x, status } : x)));
    setNote('');
    try {
      const r = await fetch(`/api/admin/sell-offers/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
      const d = await r.json().catch(() => ({}));
      if (['Accepted', 'Listed', 'Rejected'].includes(status)) setNote(d.emailed ? 'The seller has been emailed.' : 'Status saved. The seller email could not be sent (check email settings).');
    } catch { /* ignore */ }
  };
  const remove = async (id: string) => {
    if (!window.confirm('Delete this product offer?')) return;
    await fetch(`/api/admin/sell-offers/${id}`, { method: 'DELETE' }).catch(() => {});
    setOffers((o) => o.filter((x) => x.id !== id));
  };
  const fresh = offers.filter((o) => o.status === 'New').length;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-900">Product offers {fresh > 0 && <span className="ml-1 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] text-white">{fresh} new</span>}</h2>
        <button type="button" onClick={load} className="text-xs font-semibold text-blue-600 hover:underline">Refresh</button>
      </div>
      <p className="mt-1 text-xs text-slate-500">Products sent through "Sell your product" on the home page. Each one is also emailed to your notification email. Marking an offer <b>Accepted</b>, <b>Listed</b> (placed in the store) or <b>Rejected</b> emails the seller.</p>
      {note && <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">{note}</p>}
      {offers.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No product offers yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100">
          {offers.map((o) => (
            <li key={o.id} className="py-3 text-sm">
              <button type="button" onClick={() => setOpen(open === o.id ? null : o.id)} className="flex w-full flex-wrap items-baseline justify-between gap-2 text-left">
                <span className="font-semibold text-slate-900">{o.product_name} <span className="font-normal text-slate-500">· PKR {Number(o.price).toLocaleString('en-PK')} · {o.quantity} pcs</span></span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[o.status] || STATUS_STYLE.New}`}>{o.status}</span>
              </button>
              <div className="text-xs text-slate-500">{o.seller_name}{o.business_name ? ` (${o.business_name})` : ''} · {o.city} · {o.created_at}</div>
              {open === o.id && (
                <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                  <div className="grid gap-1 sm:grid-cols-2">
                    <div><b>Category:</b> {o.category}</div>
                    <div><b>Brand:</b> {o.brand || '—'}</div>
                    <div><b>Condition:</b> {o.condition}</div>
                    <div><b>Seller:</b> {o.seller_type}</div>
                    <div><b>Phone:</b> <a className="text-blue-600" href={`https://wa.me/${o.phone.replace(/\D/g, '').replace(/^0/, '92')}`} target="_blank" rel="noreferrer">{o.phone}</a></div>
                    <div><b>Email:</b> <a className="text-blue-600" href={`mailto:${o.email}?subject=${encodeURIComponent(`Your product on ShopWalk 360: ${o.product_name}`)}`}>{o.email}</a></div>
                  </div>
                  <p className="whitespace-pre-wrap">{o.description}</p>
                  {o.photos_link && <a className="inline-block font-semibold text-blue-600" href={o.photos_link} target="_blank" rel="noreferrer noopener">Open photos</a>}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {['New', 'Contacted', 'Accepted', 'Listed', 'Rejected'].map((st) => (
                      <button key={st} type="button" onClick={() => setStatus(o.id, st)} className={`rounded-lg border px-2.5 py-1 font-semibold ${o.status === st ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 text-slate-700 hover:bg-white'}`}>{st === 'Listed' ? 'Listed in store' : st}</button>
                    ))}
                    <button type="button" onClick={() => remove(o.id)} className="ml-auto rounded-lg px-2.5 py-1 font-semibold text-rose-600 hover:bg-rose-50">Delete</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
