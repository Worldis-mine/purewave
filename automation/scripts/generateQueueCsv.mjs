import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SEED_PRODUCTS } from '../../src/data/seedCatalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, '../purewave_products_queue.csv');

function csvCell(value) {
  const s = String(value ?? '').replace(/\r?\n/g, ' ');
  return `"${s.replace(/"/g, '""')}"`;
}

const headers = [
  'productId',
  'name',
  'category',
  'description',
  'retailPrice',
  'keySpecs',
  'status',
  'postedAt',
  'imageUrl',
  'caption',
  'instagramPostId',
  'error',
];

const rows = [headers.join(',')];
for (const p of SEED_PRODUCTS) {
  const keySpecs = Object.entries(p.specifications || {})
    .slice(0, 4)
    .map(([k, v]) => `${k}: ${v}`)
    .join(' | ');
  rows.push(
    [
      p.productId,
      p.name,
      p.category,
      p.description,
      p.retailPrice,
      keySpecs,
      'PENDING',
      '',
      '',
      '',
      '',
      '',
    ]
      .map(csvCell)
      .join(',')
  );
}

fs.writeFileSync(outPath, rows.join('\n') + '\n', 'utf8');
console.log(`Generated ${SEED_PRODUCTS.length} product rows -> ${outPath}`);
