import nodemailer from 'nodemailer';
import { db } from './db.js';

/** Where admin notifications go unless the admin sets another address in Settings. */
export const DEFAULT_NOTIFY_EMAIL = 'shahnawaz@sustainablesolution360.com';
/** Kept for older imports: the default public contact address. */
export const STORE_EMAIL = DEFAULT_NOTIFY_EMAIL;

function setting(key: string): string {
  try {
    return ((db.prepare('SELECT value FROM website_settings WHERE key = ?').get(key) as { value?: string } | undefined)?.value || '').trim();
  } catch {
    return '';
  }
}

/** Admin inbox for new orders, inquiries and product offers (Admin → Settings → Notification email). */
export function notifyAddress(): string {
  const v = setting('notification_email');
  return v.includes('@') ? v : DEFAULT_NOTIFY_EMAIL;
}

/** Resend (preferred) or SMTP, whichever is set up on the server. */
export function mailConfigured() {
  return !!(process.env.RESEND_API_KEY || process.env.SMTP_PASS);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Simple branded email built from label/value rows. */
function html(title: string, rows: [string, string][], note?: string) {
  const body = rows
    .map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#6b6257;font-size:13px;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;color:#1d1a16;font-size:14px;white-space:pre-wrap">${esc(v || '—')}</td></tr>`)
    .join('');
  return `<!doctype html><html><body style="margin:0;background:#f4f1ea;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:#16120d;padding:18px 24px;color:#e2c88f;font-weight:bold;font-size:16px;letter-spacing:.5px">ShopWalk 360</td></tr>
<tr><td style="padding:24px"><h1 style="margin:0 0 16px;font-size:19px;color:#1d1a16">${esc(title)}</h1>
<table role="presentation" cellpadding="0" cellspacing="0">${body}</table>
${note ? `<p style="margin:18px 0 0;color:#6b6257;font-size:13px">${esc(note)}</p>` : ''}
</td></tr></table></td></tr></table></body></html>`;
}

async function send(opts: { to: string[]; subject: string; text: string; html: string; replyTo?: string }) {
  const to = [...new Set(opts.to.map((a) => a.trim()).filter((a) => a.includes('@')))];
  if (!to.length) return;
  if (process.env.RESEND_API_KEY) {
    const from = setting('mail_from') || process.env.MAIL_FROM || 'ShopWalk 360 <orders@sustainablesolution360.com>';
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject: opts.subject, text: opts.text, html: opts.html, ...(opts.replyTo ? { reply_to: opts.replyTo } : {}) }),
    });
    if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 300)}`);
    return;
  }
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER || '';
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: { user, pass: process.env.SMTP_PASS },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
  });
  await transporter.sendMail({
    from: process.env.MAIL_FROM || `"ShopWalk 360" <${user}>`,
    to,
    replyTo: opts.replyTo,
    subject: opts.subject,
    text: opts.text,
    html: opts.html,
  });
}

/** Sends to the admin inbox. Never throws: returns false when the email could not be sent. */
export async function notifyAdmin(subject: string, title: string, rows: [string, string][], note?: string, replyTo?: string): Promise<boolean> {
  if (!mailConfigured()) {
    console.warn(`[mail] Not set up (RESEND_API_KEY or SMTP_PASS). Skipped: ${subject}`);
    return false;
  }
  try {
    const text = [title, '', ...rows.map(([k, v]) => `${k}: ${v || '—'}`), '', note || ''].join('\n');
    await send({ to: [notifyAddress()], subject, text, html: html(title, rows, note), replyTo });
    return true;
  } catch (err: any) {
    console.error('[mail] failed:', err?.message || err);
    return false;
  }
}

/** Public contact address: replies from sellers and customers go here. */
function replyAddress(): string {
  const v = setting('contact_email');
  return v.includes('@') ? v : notifyAddress();
}

/** Email to a seller or customer. Replies go to the store's support email. Never throws. */
export async function emailCustomer(to: string, subject: string, title: string, rows: [string, string][], note?: string): Promise<boolean> {
  if (!mailConfigured() || !to.includes('@')) return false;
  try {
    const text = [title, '', ...rows.map(([k, v]) => `${k}: ${v || '—'}`), '', note || ''].join('\n');
    await send({ to: [to], subject, text, html: html(title, rows, note), replyTo: replyAddress() });
    return true;
  } catch (err: any) {
    console.error('[mail] customer email failed:', err?.message || err);
    return false;
  }
}

export async function sendInquiryEmail(input: { name: string; email: string; phone: string; topic: string; message: string }) {
  return notifyAdmin(
    `ShopWalk 360 inquiry: ${input.topic}`,
    'New message from the website',
    [['Name', input.name], ['Email', input.email], ['Phone', input.phone], ['Topic', input.topic], ['Message', input.message]],
    'Reply to this email to answer the customer.',
    input.email,
  );
}
