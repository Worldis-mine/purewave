import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const imagesDir = path.join(rootDir, 'assets/products');
const outputFile = path.join(__dirname, 'cloudinaryUrls.json');

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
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

const cloudName = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
const uploadPreset = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

if (!cloudName || !uploadPreset) {
  console.error(
    'Set EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME and EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET in .env first.'
  );
  process.exit(1);
}

const existing = fs.existsSync(outputFile)
  ? JSON.parse(fs.readFileSync(outputFile, 'utf8'))
  : {};

async function uploadOne(fileName) {
  const productId = path.basename(fileName, path.extname(fileName));
  if (existing[productId]) {
    console.log(`Skipping ${productId} (already uploaded)`);
    return;
  }

  const filePath = path.join(imagesDir, fileName);
  const buffer = fs.readFileSync(filePath);
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: 'image/jpeg' }), fileName);
  form.append('upload_preset', uploadPreset);
  form.append('folder', 'califnco/products');
  form.append('public_id', productId);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: 'POST', body: form }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Upload failed for ${productId}: ${res.status} ${errText}`);
  }

  const data = await res.json();
  existing[productId] = data.secure_url;
  fs.writeFileSync(outputFile, JSON.stringify(existing, null, 2));
  console.log(`Uploaded ${productId} -> ${data.secure_url}`);
}

async function run() {
  const files = fs
    .readdirSync(imagesDir)
    .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
    .sort();

  for (const fileName of files) {
    await uploadOne(fileName);
  }
  console.log(`Complete! ${Object.keys(existing).length} URLs saved to ${outputFile}`);
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
