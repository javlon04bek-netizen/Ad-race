# AD RACE — Global Competitive Advertising & Live Leaderboard Platform

AD RACE is a global competitive advertising marketplace where advertisers compete in real time using USD live auction bids (50%) and verified daily mission points (50%) to rank at the top of the public leaderboard.

## Key Production Features
- **5 Full Languages:** Uzbek (`uz`), English (`en`), Russian (`ru`), Turkish (`tr`), and Spanish (`es`) with automatic Telegram/browser language detection and instant switcher.
- **Single Global Currency (`$` USD):** Unified USD pricing, bidding, wallet balances, and transaction history across all markets.
- **Zero Demo Listings:** Production-ready marketplace with zero fake/demo advertisements.
- **Bybit TRON (TRC20) USDT & Bybit UID Deposits:**
  - Server-side on-chain USDT verification via **TronGrid** (`POST /api/payments/trc20/verify`) against official TRC20 USDT contract `TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t`.
  - Replay-attack protection using unique TxID lock (`deposit_requests/trc20_{txHash}`).
  - 1-click Admin verification and atomic wallet crediting in `/admin`.
- **Telegram Bot Mini App Ready:** Embedded `telegram-web-app.js` bridge (`ready()`, `expand()`, auto-language detection).

## Tech Stack
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Database & Auth:** Firebase Authentication + Cloud Firestore (`onSnapshot`, `runTransaction`)
- **Security Rules:** `firestore.rules` (ABAC role enforcement, wallet conservation, admin-only deposit crediting, anti-replay mission claims)

## Environment Variables (`.env.example`)
- `PLATFORM_TRC20_ADDRESS` — Your Bybit USDT TRON (TRC20) deposit address (can also be configured live in `/admin` -> Settings)
- `PLATFORM_BYBIT_UID` — Your Bybit UID for 0-fee internal transfers (optional)
- `TRONGRID_API_KEY` — Optional TronGrid API key for higher on-chain verification rate limits

## Cloudflare Workers Free Plan Deployment
This repository is preconfigured with `@opennextjs/cloudflare`, `open-next.config.ts`, and `wrangler.jsonc`:
1. Push this project to GitHub.
2. In **Cloudflare Dashboard (`dash.cloudflare.com`) → Workers & Pages → Create → Import a repository**:
   - **Build command:** `npm run cf:build`
   - **Deploy command:** `npx wrangler deploy`
   - *(Optional Environment Variables in Cloudflare → Settings → Variables & Secrets)*: `PLATFORM_TRC20_ADDRESS`, `PLATFORM_BYBIT_UID`, `TRONGRID_API_KEY`.
3. Once deployed, Cloudflare gives you a free `https://ad-race.<your-subdomain>.workers.dev` URL.
4. Add `<your-subdomain>.workers.dev` under **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works on your Cloudflare domain.

## Telegram Bot Mini App Setup (`@BotFather`)
1. Open `@BotFather` in Telegram.
2. Select your bot -> `/newapp` or `/setmenubutton`.
3. Paste your deployed Cloudflare URL (e.g. `https://ad-race.<your-subdomain>.workers.dev`).

## First-Time Production Launch Checklist
1. Sign in with `jrohmonaliev76@gmail.com` and open `/admin`.
2. In **Settings**, enter your **Bybit TRON (TRC20) Wallet Address** and **Bybit UID**, then save.
3. Click **"Initialize Platform Baseline"** to seed categories, daily missions, and the initial active USD auction round.

