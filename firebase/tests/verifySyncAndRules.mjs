import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { initializeApp } from 'firebase/app';
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  limit,
  query,
  setDoc,
} from 'firebase/firestore';

import { SEED_PRODUCTS } from '../../src/data/seedCatalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

function loadEnv(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i > 0) out[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
  return out;
}

const env = loadEnv(path.join(rootDir, '.env'));

const app = initializeApp({
  apiKey: env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.EXPO_PUBLIC_FIREBASE_APP_ID,
});

const db = getFirestore(app);

let passed = 0;
let failed = 0;

function record(ok, label, detail = '') {
  if (ok) {
    passed += 1;
    console.log(`PASS | ${label}${detail ? ' — ' + detail : ''}`);
  } else {
    failed += 1;
    console.log(`FAIL | ${label}${detail ? ' — ' + detail : ''}`);
  }
}

async function expectDenied(label, fn) {
  try {
    await fn();
    record(false, label, 'Expected permission-denied, but request SUCCEEDED!');
  } catch (err) {
    const code = err?.code || '';
    record(
      code === 'permission-denied',
      label,
      code || err?.message || 'unknown error'
    );
  }
}

async function run() {
  console.log('=== PureWave Firestore Integration & Security Audit ===');

  try {
    const prodSnap = await getDocs(collection(db, 'products'));
    const hasWholesaleLeak = prodSnap.docs.some(
      (d) => 'wholesalePrice' in d.data()
    );
    const liveIds = new Set(prodSnap.docs.map((d) => d.id));
    const missingSeedIds = SEED_PRODUCTS.filter((p) => !liveIds.has(p.productId)).map(
      (p) => p.productId
    );
    record(
      true,
      'Public read products',
      `${prodSnap.size} docs found${missingSeedIds.length ? ` (missing from seed: ${missingSeedIds.join(', ')})` : ' (all 52 seeded!)'}`
    );
    record(
      !hasWholesaleLeak,
      'No wholesalePrice leaked in public products',
      hasWholesaleLeak ? 'LEAK DETECTED' : 'clean'
    );
  } catch (err) {
    record(false, 'Public read products', err?.code || err?.message);
  }

  try {
    const catSnap = await getDocs(collection(db, 'categories'));
    record(true, 'Public read categories', `${catSnap.size} docs found`);
  } catch (err) {
    record(false, 'Public read categories', err?.code || err?.message);
  }

  const privateCollections = [
    'dealerPricing',
    'users',
    'customers',
    'dealers',
    'carts',
    'orders',
    'payments',
    'serviceRequests',
    'notifications',
  ];

  for (const col of privateCollections) {
    await expectDenied(`Unauthenticated read DENIED on ${col}`, () =>
      getDocs(query(collection(db, col), limit(1)))
    );
  }

  await expectDenied('Unauthenticated write DENIED on products', () =>
    setDoc(doc(db, 'products', 'security-probe-check'), { name: 'probe' })
  );

  await expectDenied('Unauthenticated write DENIED on orders', () =>
    setDoc(doc(db, 'orders', 'security-probe-check'), { total: 0 })
  );

  await expectDenied('Unauthenticated write DENIED on dealerPricing', () =>
    setDoc(doc(db, 'dealerPricing', 'security-probe-check'), { wholesalePrice: 1 })
  );

  await expectDenied('Unauthenticated write DENIED on notifications', () =>
    setDoc(doc(db, 'notifications', 'security-probe-check'), { title: 'spoof' })
  );

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

run();
