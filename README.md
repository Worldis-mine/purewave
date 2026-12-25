# PureWave — Water Purifier E-Commerce Ecosystem

Complete Round 1 Software Developer Technical Assignment built on a **₹0 free-tier stack**, combining:

1. **Android Mobile Application** (root directory — React Native, Expo SDK 58, JavaScript, Expo Router) for **Customers** and **Dealers**
2. **Admin Web Panel & Serverless API** ([`admin/`](admin/) — React 19, Vite 6, Tailwind CSS v4, Vercel Functions)
3. **AI Instagram Automation** ([`automation/`](automation/) — n8n in Docker, Google Sheets, Gemini 2.5 Flash, Hugging Face `FLUX.1-schnell`, Cloudinary, Meta Graph API v21.0 + optional WAHA WhatsApp Status bonus)

All three components share one **Firebase Spark** project (`califnco-f7ca3`) with role-based Firestore Security Rules and live `onSnapshot` synchronization.

---

## Architecture Overview

```text
purewave/
├── src/                        # Expo Router mobile app (Customer + Dealer roles)
│   ├── app/
│   │   ├── (auth)/             # Welcome, role login, Customer/Dealer signup, Pending screen
│   │   ├── (customer)/         # Home, Catalog, Cart, Orders, Profile, Checkout, Service, Notifications
│   │   └── (dealer)/           # Wholesale Home, Catalog, Bulk Cart, Orders, Profile, Checkout, Notifications
│   ├── components/             # Common UI, Product cards/lightbox, OSM Map Picker, Razorpay modal
│   ├── context/                # AuthContext, ThemeContext (dark mode), CartContext, DealerCartContext
│   ├── data/seedCatalog.js     # 52 realistic products across 5 categories
│   ├── hooks/                  # useAuth, useProducts, useCart, useDealerCart, useTheme, useUnreadNotifications
│   ├── services/               # Firebase, Auth, Products, Orders, Service, Payments, Geocoding, Push, Email/SMS
│   ├── theme/                  # Light/Dark design tokens
│   └── utils/                  # Currency/date formatters & form validators
├── assets/products/            # 52 unique product images (mirrored identically to admin/public/products/)
├── admin/                      # Separate React + Vite + Tailwind Admin Website (Vercel root)
│   ├── api/                    # Vercel serverless backend (Razorpay create/verify HMAC, TextBee SMS, Expo Push)
│   ├── public/products/        # Mirrored 52 product images
│   └── src/                    # Dashboard, Orders, Dealers, Customers, Products, Service Desk
├── firebase/
│   ├── firestore.rules         # Role-based security rules (wholesale isolation, immutable roles)
│   ├── firestore.indexes.json  # 7 composite Firestore indexes
│   ├── seed/                   # Catalog & Cloudinary upload scripts
│   └── tests/verifySyncAndRules.mjs  # 16 live Firestore security & sync checks
├── automation/
│   ├── workflows/              # Importable n8n Instagram + bonus WhatsApp JSON workflows
│   ├── scripts/                # CSV queue generator (52 products)
│   ├── documentation/          # Setup guide & free-tier tool alternatives
│   ├── docker-compose.yml      # n8n (Asia/Kolkata, :5678) + optional WAHA (--profile bonus, :3000)
│   └── purewave_products_queue.csv
├── eas.json                    # Expo EAS development / preview APK / production build profiles
└── DEVELOPMENT_PROGRESS.md     # Full module history & verification notes
```

---

## Core Features Implemented

### Android App — Customer Role
- Email/password registration, login, persistence, profile management & dark mode toggle
- **52 realistic water purifier products** across 5 categories: Water Purifiers (12), Water Dispensers (10), Pumps (10), Filters (10), Spare Parts (10)
- Search, category filtering, sorting, in-stock filter, detailed specifications & pinch/double-tap **Image Lightbox**
- Shopping cart synced to `AsyncStorage` + Firestore `carts/{uid}` (free delivery ≥ ₹2,000, ₹99 below)
- **OpenStreetMap** interactive pin/search/GPS delivery address picker (`Leaflet` WebView + Geoapify/Nominatim fallback)
- **Razorpay Test Mode** checkout via Vercel server-side order creation & timing-safe HMAC-SHA256 verification
- Live order confirmation, order history, status timeline (`placed → confirmed → processing → shipped → delivered`)
- **Service Booking** (installation, repair, TDS check, filter change, AMC) synced with Admin Service Desk
- **EmailJS**, **TextBee SMS proxy**, **Expo local notifications** (plus remote push token registration for EAS builds), and in-app live Notifications screen

### Android App — Dealer Role
- Separate Dealer registration (business details, GST) starting in `dealerStatus: "pending"`
- Real-time approval screen that unlocks automatically when an Admin approves the dealer
- **Wholesale pricing isolation**: `wholesalePrice` is stored strictly in `dealerPricing/{productId}`, readable only by `approved` dealers and admins (never exposed in public `products/{productId}`)
- Minimum Order Quantity (MOQ) enforcement, separate Bulk Cart (free freight ≥ ₹15,000, ₹249 below), wholesale savings display, PO/GST fields, and B2B order history (`PW-B2B-YYYYMMDD-XXXX`)

### Admin Web Panel (`admin/`)
- Protected Admin login (`role === "admin"` verified against Firestore `users/{uid}`)
- Live Dashboard KPIs (orders, pending/completed, customers, dealers, pending approvals, service tickets)
- Order Management with search, filters, Order ID copy button, status & payment updates
- Dealer Management (Approve / Reject with automatic live push/in-app notification docs)
- Product Management (add/edit/delete retail, wholesale, MOQ, stock, images)
- Service Desk & Customer Directory — all backed by live Firestore `onSnapshot` listeners
- Code-split Vite production bundle (`admin/vite.config.js`)

### AI Instagram Automation (`automation/`)
- Daily `9:00 AM IST` scheduled n8n trigger → reads next `PENDING` row from Google Sheets → generates caption + hashtags via **Gemini 2.5 Flash** → generates image via **Hugging Face `FLUX.1-schnell`** → uploads public URL to **Cloudinary** → publishes via **Meta Instagram Graph API v21.0** → marks Sheet row `POSTED`
- Optional **WAHA WhatsApp Status** bonus workflow (`docker compose --profile bonus up -d`)
- See [automation/documentation/SETUP_GUIDE.md](automation/documentation/SETUP_GUIDE.md) and [automation/documentation/TOOL_ALTERNATIVES.md](automation/documentation/TOOL_ALTERNATIVES.md)

---

## Security Design

- `.env`, `admin/.env`, and `automation/.env` are excluded from Git via `.gitignore`
- `EXPO_PUBLIC_` and `VITE_` prefixes hold **only** public client identifiers
- `RAZORPAY_KEY_SECRET`, `FIREBASE_SERVICE_ACCOUNT_JSON`, and `TEXTBEE_*` live **exclusively** in Vercel serverless environment variables (`admin/api/`)
- Payment status is verified server-side with HMAC-SHA256 (`crypto.timingSafeEqual`) before writing `paymentStatus: "paid"` via `firebase-admin`
- Users cannot escalate their own `role` or `dealerStatus` in Firestore
- Customers and dealers are strictly isolated to their own orders, carts, notifications, and service requests

---

## Quick Start (Local Development)

### 1. Mobile App (Expo Go)
```powershell
npm install
Copy-Item .env.example .env   # Fill in EXPO_PUBLIC_* values
npm start                     # Scan QR code in Expo Go on Android
```
> Remote Android push notifications are disabled in Expo Go starting from SDK 53+. Local notifications work in Expo Go; build an APK via `eas build --profile preview` for remote push testing.

### 2. Admin Web Panel
```powershell
cd admin
npm install
Copy-Item .env.example .env   # Fill in VITE_FIREBASE_* + server-only keys
npm run dev                   # Opens http://localhost:5173
```

### 3. Firebase Rules & Seeding
See [firebase/README.md](firebase/README.md). To seed/repair all 52 products (including `cal-spr-03`):
```powershell
node firebase/seed/seedProducts.mjs
```

### 4. n8n Automation (Docker)
Start Docker Desktop first, then:
```powershell
cd automation
Copy-Item .env.example .env   # Fill in Gemini, HF, Cloudinary, Sheet ID, Meta keys
docker compose up -d          # Opens http://localhost:5678
```
> Local Docker n8n runs scheduled triggers **only while your PC and Docker Desktop are running**.

---

## Verification Commands

```powershell
# Mobile ESLint (0 errors, 0 warnings)
npx eslint src --max-warnings=0

# Mobile Android Hermes bundle export check
npx expo export --platform android --output-dir .expo/verify-export

# Admin production build
npm --prefix admin run build

# Live Firestore security & sync checks (16 checks)
node firebase/tests/verifySyncAndRules.mjs

# Docker Compose validation
docker compose -f automation/docker-compose.yml config --quiet
```

---

## Deploying to Production

### Admin Panel + Serverless API → Vercel
1. Push repository to GitHub (verify `.env` files are **not** staged).
2. Import repo at https://vercel.com/new.
3. Set **Root Directory** to `admin` (Framework Preset: `Vite`, Output: `dist`).
4. Add environment variables in **Vercel → Project Settings → Environment Variables**:
   - Client: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
   - Server-only: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `FIREBASE_SERVICE_ACCOUNT_JSON` (exact single-line JSON), `TEXTBEE_API_KEY`, `TEXTBEE_DEVICE_ID`
5. Click **Deploy**, then copy the deployed URL (`https://<your-app>.vercel.app`) into root `.env` as `EXPO_PUBLIC_API_BASE_URL` and restart Metro.

### Android APK → Expo EAS (Optional Preview Build for Remote Push)
```powershell
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

---

## Free-Tier Services & Documented Alternatives

| Area | Primary Tool | Zero-Cost Alternative |
| --- | --- | --- |
| Auth & Database | Firebase Spark (Auth + Firestore) | — |
| Image Hosting | Cloudinary (unsigned preset) | ImgBB API |
| Payments | Razorpay Test Mode | — |
| Maps & Geocoding | OpenStreetMap + Leaflet + Geoapify | Nominatim (built-in fallback) |
| Email | EmailJS | — |
| SMS | TextBee (Android gateway proxy) | — |
| AI Captions | Gemini 2.5 Flash | Groq (`llama-3.3-70b-versatile`) |
| AI Images | Hugging Face `FLUX.1-schnell` | Cloudflare Workers AI (avoided Pollinations: returned `HTTP 402`) |
| Scheduler | n8n (Docker) | Make.com free tier |
| Hosting | Vercel (Admin + `/api/*`) | — |

---

## Environment Variables Reference

See [.env.example](.env.example), [admin/.env.example](admin/.env.example), and [automation/.env.example](automation/.env.example).

**Important Security Reminder:** If a Firebase Admin service account key is ever pasted into a chat or log, delete it in **Firebase Console → Project Settings → Service accounts** and generate a new key after submission.
