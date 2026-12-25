# PureWave Admin Web Panel

Separate React.js + Vite + Tailwind CSS Admin Console & Vercel serverless backend connected to the same Firebase project as the PureWave Android app.

## Local Development
```powershell
cd admin
npm install
npm run dev
```
Open `http://localhost:5173` and sign in with a Firebase Auth account whose Firestore `users/{uid}` document has `role: "admin"` (see `../firebase/README.md`).

## Environment Variables
Copy `admin/.env.example` to `admin/.env` (automatically ignored by Git):
- **Client (`VITE_FIREBASE_*`):** All 6 public Firebase Web config keys.
- **Server-only (Vercel API routes in `admin/api/`):** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `FIREBASE_SERVICE_ACCOUNT_JSON` (single-line JSON), `TEXTBEE_API_KEY`, `TEXTBEE_DEVICE_ID`, and optional `ALLOWED_ORIGINS`.

## Deploy Live on Vercel
1. Push this repo to GitHub.
2. Go to https://vercel.com/new and import your repository.
3. Set **Root Directory** to `admin`.
4. Confirm **Framework Preset** is `Vite` (`npm run build` → `dist`).
5. Add all 6 `VITE_FIREBASE_*` variables **plus** your server-only API keys (`RAZORPAY_*`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `TEXTBEE_*`) under **Environment Variables**.
6. Click **Deploy**. `admin/vercel.json` routes `/api/*` to serverless functions and everything else to `index.html`.
7. Copy the live Vercel URL into the mobile root `.env` as `EXPO_PUBLIC_API_BASE_URL`.
