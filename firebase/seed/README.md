# Seeding PureWave Catalog (52 Products) & Cloudinary Images

All 52 products already have matching studio photography bundled under `assets/products/*.jpg`, so the mobile app shows crisp unique imagery immediately in Expo Go.

## Step 1 (Optional before Module 6, Recommended for Web Admin) — Upload Images to Cloudinary
1. Create a free Cloudinary account at https://cloudinary.com/.
2. Go to **Settings → Upload → Upload presets → Add upload preset**.
   - Signing Mode: **Unsigned**
   - Folder: `califnco/products`
   - Save the preset name.
3. Add these two values to `c:/Users/SOBAN/califnco/.env`:
   ```env
   EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
   EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET=your_unsigned_preset
   ```
4. Run:
   ```powershell
   node firebase/seed/uploadToCloudinary.mjs
   ```
   This saves all 52 public `https://res.cloudinary.com/...` URLs into `firebase/seed/cloudinaryUrls.json`.

## Step 2 — Seed Firestore (`categories`, `products`, `dealerPricing`)
Ensure you have created an Admin user in Firebase (`users/{uid}` with `role: "admin"`) per `firebase/README.md`, then run:

```powershell
node firebase/seed/seedProducts.mjs
```

It will prompt for your Admin email and password, then atomically write:
- `5` documents in `categories`
- `52` public documents in `products` (no wholesale price leaked!)
- `52` protected documents in `dealerPricing` (readable only by approved dealers & admins)

If `cloudinaryUrls.json` exists, it automatically uses your public Cloudinary CDN URLs; otherwise it uses `local:<productId>` which the mobile app resolves directly from `assets/products/`. Re-run `seedProducts.mjs` after uploading to Cloudinary to upgrade all Firestore products to live HTTPS URLs.
