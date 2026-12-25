import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { fileURLToPath } from 'node:url';

import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

import { SEED_CATEGORIES, SEED_PRODUCTS } from '../../src/data/seedCatalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) {
    return;
  }
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(rootDir, '.env'));

const cloudinaryMapPath = path.join(__dirname, 'cloudinaryUrls.json');
const cloudinaryUrls = fs.existsSync(cloudinaryMapPath)
  ? JSON.parse(fs.readFileSync(cloudinaryMapPath, 'utf8'))
  : {};

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

for (const [k, v] of Object.entries(firebaseConfig)) {
  if (!v) {
    console.error(`Missing Firebase env var for ${k} in .env`);
    process.exit(1);
  }
}

async function run() {
  const rl = readline.createInterface({ input, output });
  const adminEmail =
    process.env.SEED_ADMIN_EMAIL ||
    (await rl.question('Admin email (role=admin in Firestore): '));
  const adminPassword =
    process.env.SEED_ADMIN_PASSWORD ||
    (await rl.question('Admin password: '));
  rl.close();

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  console.log('Signing in as admin...');
  await signInWithEmailAndPassword(auth, adminEmail.trim(), adminPassword);

  const batch = writeBatch(db);

  for (const cat of SEED_CATEGORIES) {
    batch.set(
      doc(db, 'categories', cat.id),
      {
        ...cat,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  for (const item of SEED_PRODUCTS) {
    const { wholesalePrice, ...publicProduct } = item;
    const resolvedImage = cloudinaryUrls[item.productId] || item.imageUrl;

    batch.set(
      doc(db, 'products', item.productId),
      {
        ...publicProduct,
        imageUrl: resolvedImage,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    batch.set(
      doc(db, 'dealerPricing', item.productId),
      {
        productId: item.productId,
        wholesalePrice,
        minBulkQty: item.minBulkQty,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  console.log(
    `Committing ${SEED_CATEGORIES.length} categories, ${SEED_PRODUCTS.length} products, and ${SEED_PRODUCTS.length} isolated dealerPricing docs...`
  );
  await batch.commit();
  console.log('Done! Seed complete.');
  process.exit(0);
}

run().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
