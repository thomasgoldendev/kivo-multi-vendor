/**
 * seed-images.ts
 *
 * Downloads 2 relevant images for every product, saves them to uploads/products/,
 * and creates ProductImage records. The first image is set as the thumbnail.
 * Keywords are derived from each product's name + its category, so this works
 * for any seeded catalog (no hardcoded product map). Re-running clears old seed
 * images and re-downloads fresh ones.
 *
 * Run from backend/:
 *   DB_PASSWORD=root npx tsx prisma/seed-images.ts
 */

import 'dotenv/config';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  unlinkSync,
  writeFileSync,
} from 'fs';
import { join } from 'path';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { buildDatabaseUrl } from '../src/common/database-url';

const adapter = new PrismaMariaDb(buildDatabaseUrl());
const prisma = new PrismaClient({ adapter });

const UPLOADS_DIR = join(__dirname, '..', 'uploads', 'products');
const IMAGES_PER_PRODUCT = 2;

// Words that don't help an image search (variant/qualifier/filler tokens).
const STOP_WORDS = new Set([
  'pro',
  'max',
  'plus',
  'lite',
  'mini',
  'deluxe',
  'set',
  'pack',
  'box',
  'kit',
  'the',
  'and',
  'with',
  'for',
  'of',
  'a',
]);

/** Builds comma-separated loremflickr keywords from a product name + category. */
function keywordsFor(name: string, category: string): string {
  const nameWords = name
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w))
    .slice(0, 2);
  const categoryWord = category
    .toLowerCase()
    .replace(/[^a-z ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)[0];
  const keywords = [...new Set([...nameWords, categoryWord].filter(Boolean))];
  return keywords.length ? keywords.join(',') : 'product';
}

async function downloadImage(url: string, destPath: string): Promise<void> {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buffer = await res.arrayBuffer();
  writeFileSync(destPath, Buffer.from(buffer));
}

async function main() {
  if (!existsSync(UPLOADS_DIR)) {
    mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  // ── 1. Clear old seed images from DB and disk ───────────────────────────
  console.log('🧹  Clearing existing seed images...');
  await prisma.product.updateMany({ data: { thumbnailId: null } });
  await prisma.productImage.deleteMany({
    where: { url: { startsWith: '/uploads/products/product-' } },
  });
  for (const file of readdirSync(UPLOADS_DIR)) {
    if (file.startsWith('product-')) unlinkSync(join(UPLOADS_DIR, file));
  }
  console.log('   Done.\n');

  // ── 2. Fetch all products with their category for keyword context ────────
  const products = await prisma.product.findMany({
    select: {
      id: true,
      name: true,
      subcategory: { select: { name: true, category: { select: { name: true } } } },
    },
    orderBy: { id: 'asc' },
  });

  console.log(`📸  Downloading images for ${products.length} products...\n`);

  let withImages = 0;
  for (const product of products) {
    const category =
      product.subcategory?.category?.name ?? product.subcategory?.name ?? '';
    const keywords = keywordsFor(product.name, category);
    process.stdout.write(`  ⬇  [${product.id}] ${product.name} (${keywords}) `);

    let thumbnailId: number | null = null;
    let successCount = 0;

    for (let i = 0; i < IMAGES_PER_PRODUCT; i++) {
      const lock = product.id * 10 + i + 1; // deterministic, distinct per image
      const filename = `product-${product.id}-img${i + 1}-${lock}.jpg`;
      const filePath = join(UPLOADS_DIR, filename);
      const imageUrl = `https://loremflickr.com/640/480/${keywords}?lock=${lock}`;

      try {
        await downloadImage(imageUrl, filePath);
        const image = await prisma.productImage.create({
          data: {
            url: `/uploads/products/${filename}`,
            alt: `${product.name} - image ${i + 1}`,
            productId: product.id,
          },
        });
        if (i === 0) thumbnailId = image.id;
        successCount++;
      } catch {
        process.stdout.write(`✗(img${i + 1}) `);
      }
    }

    if (thumbnailId !== null) {
      await prisma.product.update({
        where: { id: product.id },
        data: { thumbnailId },
      });
      withImages++;
      console.log(`... ✓ ${successCount}/${IMAGES_PER_PRODUCT} images`);
    } else {
      console.log(`... ✗ FAILED (no images downloaded)`);
    }
  }

  console.log(`\n✅  Done! ${withImages}/${products.length} products have images.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
