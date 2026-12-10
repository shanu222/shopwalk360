# Deploying ShopWalk 360

Frontend → **Vercel** (static Vite build). Backend API → **Railway** (Express). Media → **Cloudflare R2**.
Both platforms deploy from the same GitHub repo; each only runs its own part:

- Vercel uses `vercel.json` (`vite build` → `dist`). `.vercelignore` excludes `server/`, `server.ts` and the database.
- Railway uses `railway.json` (`npm start` → `tsx server.ts`, health check `/health`). The API does **not** serve the frontend unless `SERVE_FRONTEND=true`.

## 1. Railway (backend)
1. New Project → Deploy from GitHub repo.
2. Add a **Volume** mounted at `/data` (the SQLite database and any local uploads live there; without it data is lost on every redeploy).
3. Add the variables below, deploy, then Settings → Networking → Generate Domain (e.g. `https://shopwalk360-api.up.railway.app`).
4. Check `https://<railway-domain>/health` returns `{"ok":true}`.

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `AUTH_SECRET` | long random string (`openssl rand -hex 32`) |
| `CORS_ORIGINS` | your Vercel URL(s), comma separated, e.g. `https://shopwalk360.vercel.app` |
| `ADMIN_EMAIL` | your admin login email |
| `ADMIN_PASSWORD` | strong password (min 10 chars) |
| `ADMIN_NAME` | name shown in admin (optional) |
| `DATABASE_PATH` | `/data/shopwalk360.db` |
| `UPLOAD_DIR` | `/data/uploads` |
| `PUBLIC_API_URL` | the Railway domain, e.g. `https://shopwalk360-api.up.railway.app` |
| `R2_ACCOUNT_ID` | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` | R2 API token access key |
| `R2_SECRET_ACCESS_KEY` | R2 API token secret |
| `R2_BUCKET` | bucket name |
| `R2_PUBLIC_URL` | public bucket URL (r2.dev or custom domain), no trailing slash |
| `GEMINI_API_KEY` | optional – product assistant AI answers |
| `AVATAR_PROVIDER_*`, `TRYON_PROVIDER_*` | optional – only if you sign up for those services |

Railway sets `PORT` itself — do not add it.

### Cloudflare R2 setup
- Create the bucket, enable public access (r2.dev subdomain or custom domain) and put that URL in `R2_PUBLIC_URL`.
- Bucket → Settings → CORS policy: allow `GET`/`HEAD` from your Vercel origin (needed for 3D video textures and GLB models).
- If R2 vars are missing, uploads fall back to the Railway volume (`UPLOAD_DIR`).

### About Cloudflare D1
The product database is SQLite (better-sqlite3) stored on the Railway volume. Cloudflare D1 is not used: the whole API is written against synchronous SQLite, and D1 is only reachable through an async HTTP/Workers API, so moving to it means rewriting every query. Cloudflare is used for media storage (R2).

## 2. Vercel (frontend)
1. New Project → import the same GitHub repo. Framework preset: Vite (taken from `vercel.json`).
2. Environment variable (only one):

| Variable | Value |
|---|---|
| `VITE_API_URL` | the Railway domain, e.g. `https://shopwalk360-api.up.railway.app` (no trailing slash) |

3. Deploy. Then copy the Vercel URL into Railway's `CORS_ORIGINS` and redeploy Railway.

## 3. URLs
- Customer store: `https://<vercel-domain>/`
- Admin: `https://<vercel-domain>/admin` (not linked anywhere in the customer site). Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

## 4. After first login
Admin → Settings: fill in business address, phone, support email, About us, returns policy, shipping rates and (if you accept it) bank details — the storefront shows only what you enter. Card payments are disabled until a real payment gateway is integrated; Cash on Delivery and (if bank details exist) Bank Transfer work.

## 5. Store email (info@shopwalk360.com)
Inquiries from the website are sent with Namecheap Private Email.

1. In Namecheap, open the `info@shopwalk360.com` mailbox and set its password.
2. On Railway, add these variables and redeploy:

| Variable | Value |
|---|---|
| `SMTP_HOST` | `mail.privateemail.com` |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | `info@shopwalk360.com` |
| `SMTP_PASS` | the mailbox password |
| `INQUIRY_TO` | `info@shopwalk360.com` |

Outgoing mail uses SSL on port 465 (port 587 also works if you set `SMTP_PORT` to `587`). Incoming mail, if you read it in another app, is IMAP `mail.privateemail.com` port `993` with SSL. Until `SMTP_PASS` is set, the form still saves the message and the admin can read it under Settings.

## 6. Custom domain (www.shopwalk360.com)
- Namecheap DNS: `A @ 216.198.79.1` and `CNAME www → <your-project>.vercel-dns-017.com` (as shown in Vercel → Domains).
- The backend always accepts requests from `https://www.shopwalk360.com` and `https://shopwalk360.com`; keep any other origins (e.g. `https://shopwalk360.vercel.app`) in `CORS_ORIGINS`.
- Cloudflare R2 → bucket → CORS: add `https://www.shopwalk360.com` and `https://shopwalk360.com` to `AllowedOrigins`.
- Optional API subdomain: in Railway → Settings → Networking → Custom Domain add `api.shopwalk360.com`, create the CNAME Railway shows in Namecheap, then set `VITE_API_URL` (Vercel) and `PUBLIC_API_URL` (Railway) to `https://api.shopwalk360.com` and redeploy both.


## Email notifications (orders, customer messages, "Sell your product")

Notifications go to the **Notification email** in Admin → Settings (default `shahnawaz@sustainablesolution360.com`).
The server sends with Resend if `RESEND_API_KEY` is set, otherwise with SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`).

Railway variables for Resend:

```
RESEND_API_KEY=re_...            # from the Resend account where sustainablesolution360.com is verified
MAIL_FROM=ShopWalk 360 <orders@sustainablesolution360.com>
```

Sellers get a confirmation after "Sell your product" and customers get an order confirmation, both from `MAIL_FROM`; their replies go to the Support email in Admin → Settings.

Use Admin → Settings → "Send test email" to check it.


## Customer and seller sign-in (Firebase: Google + email)

1. Firebase console → Add project (e.g. `shopwalk360`) → Build → Authentication → Get started.
   Sign-in method: enable **Email/Password** and **Google**.
2. Authentication → Settings → Authorized domains: add `shopwalk360.com`, `www.shopwalk360.com` and the Vercel address.
3. Project settings → Your apps → Web (`</>`) → register → copy `apiKey`, `authDomain`, `projectId`, `appId`
   into Admin → Settings → Customer sign-in and emails → Save.

Nothing is needed on Railway for sign-in: the server checks Firebase tokens with Google's public keys.
Email accounts must confirm their address (Firebase sends the link). Older store accounts still sign in with
their existing password. Sellers must sign in before "Sell your product"; marking an offer Accepted, Listed
or Rejected in Admin emails the seller.
