# PureWave Firebase Setup Guide (Free Spark Plan)

Follow these steps once in your browser to connect the mobile app and Admin Panel to Firebase at ₹0 cost.

## 1. Create a Firebase Project
1. Go to https://console.firebase.google.com/ and sign in with Google.
2. Click **Add project** and name it `purewave-water-purifier` (or similar).
3. Disable Google Analytics (optional, simpler for Spark plan) and click **Create project**.

## 2. Register a Web App (used by Expo JS SDK & Admin Panel)
1. On the Project Overview page, click the **Web (`</>`)** icon.
2. Name it `purewave-app`, skip Firebase Hosting, and click **Register app**.
3. Copy the values inside `firebaseConfig` into a new `.env` file in `c:/Users/SOBAN/califnco/.env` (copied from `.env.example`):

```env
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
EXPO_PUBLIC_FIREBASE_APP_ID=...
```

## 3. Enable Email/Password Authentication
1. Left sidebar → **Build → Authentication → Get started**.
2. Open **Sign-in method** → **Email/Password** → Enable → **Save**.

## 4. Create Cloud Firestore Database
1. Left sidebar → **Build → Firestore Database → Create database**.
2. Choose a nearby region (e.g., `asia-south1` Mumbai) → start in **production mode** → **Create**.
3. Open the **Rules** tab, paste the contents of `firebase/firestore.rules`, and click **Publish**.

## 5. Create Your First Admin Account (Secure Manual Step)
Users cannot assign themselves the `admin` role from the mobile app or web UI.
1. Go to **Authentication → Users → Add user** and create your admin login (e.g., `admin@purewave.in`).
2. Copy the generated **User UID**.
3. Go to **Firestore Database → Start collection** → Collection ID: `users` → Document ID: `<paste UID>`.
4. Add fields:
   - `uid` (string): `<paste UID>`
   - `name` (string): `PureWave Admin`
   - `email` (string): `admin@purewave.in`
   - `phone` (string): `9876543210`
   - `role` (string): `admin`
   - `dealerStatus` (null): `null`

## 6. Security Notes
- Never commit `.env` to Git (it is already in `.gitignore`).
- Customers can never read `dealerPricing` or other users' orders/service requests.
- Wholesale pricing is stored separately in `dealerPricing/{productId}` and unlocked only for `dealerStatus == "approved"` or `role == "admin"`.
- New dealers always register with `dealerStatus == "pending"` and must be approved by an Admin.
