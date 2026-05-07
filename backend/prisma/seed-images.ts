/**
 * seed-images.ts
 *
 * Downloads 1–3 relevant images for every product, saves them to uploads/products/,
 * and creates ProductImage records. The first image is set as the thumbnail.
 * Re-running clears old seed images and re-downloads fresh ones.
 *
 * Run from backend/:
 *   DB_PASSWORD=root npx tsx prisma/seed-images.ts
 */

import 'dotenv/config';
import { existsSync, mkdirSync, readdirSync, unlinkSync } from 'fs';
import { join } from 'path';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { buildDatabaseUrl } from '../src/common/database-url';

const adapter = new PrismaMariaDb(buildDatabaseUrl());
const prisma = new PrismaClient({ adapter });

const UPLOADS_DIR = join(__dirname, '..', 'uploads', 'products');

// ── Image map ────────────────────────────────────────────────────────────────
// Each product gets 1–3 images. `locks` is an array of loremflickr lock IDs —
// different locks give different real Flickr photos for the same keywords.
const IMAGE_MAP: Record<string, { keywords: string; locks: number[] }> = {
  'Organic Chicken & Rice Dog Food':   { keywords: 'dog,food,kibble',        locks: [101, 201, 301] },
  'Puppy Growth Formula':              { keywords: 'puppy,dog',               locks: [102, 202] },
  'Senior Dog Vitality Blend':         { keywords: 'dog,senior,pet',          locks: [103, 203, 303] },
  'Wild Salmon Cat Feast':             { keywords: 'cat,food,bowl',           locks: [104, 204] },
  'Kitten Starter Pack':               { keywords: 'kitten,cat,cute',         locks: [105, 205, 305] },
  'Leather Adjustable Dog Collar':     { keywords: 'dog,collar,leash',        locks: [106, 206] },
  'Cozy Cloud Pet Bed – Large':        { keywords: 'dog,bed,sleeping',        locks: [107, 207, 307] },
  'Cat Window Hammock':                { keywords: 'cat,window,perch',        locks: [108, 208] },
  'Reflective Safety Harness':         { keywords: 'dog,harness,walk',        locks: [109, 209, 309] },
  '20-Gallon Starter Aquarium Kit':    { keywords: 'aquarium,fish,tank',      locks: [110, 210] },
  'Coral Reef Decoration Set':         { keywords: 'coral,reef,underwater',   locks: [111, 211, 311] },
  'Water Conditioner & Dechlorinator': { keywords: 'aquarium,water,filter',   locks: [112, 212] },
  'Tropical Fish Flake Mix':           { keywords: 'tropical,fish,aquarium',  locks: [113, 213, 313] },
  'Tropical Seed & Fruit Blend':       { keywords: 'parrot,bird,seeds',       locks: [114, 214] },
  'Canary Song Seed Mix':              { keywords: 'canary,bird,yellow',      locks: [115, 215, 315] },
  'Spacious Flight Cage':              { keywords: 'bird,cage,aviary',        locks: [116, 216] },
  'Foraging Puzzle Toy':               { keywords: 'parrot,toy,enrichment',   locks: [117, 217, 317] },
  'Indestructible Rubber Ball':        { keywords: 'dog,ball,play',           locks: [118, 218] },
  'Tug-of-War Rope Toy':               { keywords: 'dog,rope,toy',            locks: [119, 219, 319] },
  'Interactive Treat Puzzle':          { keywords: 'dog,puzzle,treat',        locks: [120, 220] },
  'Feather Wand Cat Toy':              { keywords: 'cat,play,feather',        locks: [121, 221, 321] },
  'Catnip Mouse Set (5-pack)':         { keywords: 'cat,toy,mouse',           locks: [122, 222] },
  'Oatmeal & Aloe Dog Shampoo':        { keywords: 'dog,bath,grooming',       locks: [123, 223, 323] },
  'Professional Deshedding Tool':      { keywords: 'dog,grooming,brush',      locks: [124, 224] },
  'Cat Grooming Glove':                { keywords: 'cat,grooming,brush',      locks: [125, 225, 325] },
  'Pet Nail Clipper Kit':              { keywords: 'pet,nail,grooming',       locks: [126, 226] },
  'Lavender Calming Spray':            { keywords: 'lavender,calm,aromatherapy', locks: [127, 227, 327] },
};

// ── Helpers ──────────────────────────────────────────────────────────────────

async function downloadImage(url: string, destPath: string): Promise<void> {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buffer = await res.arrayBuffer();
  const { writeFileSync } = await import('fs');
  writeFileSync(destPath, Buffer.from(buffer));
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  if (!existsSync(UPLOADS_DIR)) {
    mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  // ── 1. Clear old seed images from DB ──────────────────────────────────────
  console.log('🧹  Clearing existing seed images...');
  await prisma.product.updateMany({ data: { thumbnailId: null } });
  await prisma.productImage.deleteMany({
    where: { url: { startsWith: '/uploads/products/product-' } },
  });

  // Delete old seed files from disk (keep non-seed uploads)
  const existing = readdirSync(UPLOADS_DIR);
  for (const file of existing) {
    if (file.startsWith('product-')) {
      unlinkSync(join(UPLOADS_DIR, file));
    }
  }
  console.log('   Done.\n');

  // ── 2. Fetch all products ──────────────────────────────────────────────────
  const products = await prisma.product.findMany({
    select: { id: true, name: true },
    orderBy: { id: 'asc' },
  });

  console.log(`📸  Downloading images for ${products.length} products...\n`);

  for (const product of products) {
    const mapping = IMAGE_MAP[product.name];
    if (!mapping) {
      console.warn(`  ⚠  No mapping for "${product.name}" — skipping`);
      continue;
    }

    const { keywords, locks } = mapping;
    process.stdout.write(`  ⬇  [${product.id}] ${product.name} `);

    let thumbnailId: number | null = null;
    let successCount = 0;

    for (let i = 0; i < locks.length; i++) {
      const lock = locks[i];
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

        if (i === 0) {
          thumbnailId = image.id;
        }
        successCount++;
      } catch (err) {
        process.stdout.write(`✗(img${i + 1}) `);
      }
    }

    if (thumbnailId !== null) {
      await prisma.product.update({
        where: { id: product.id },
        data: { thumbnailId },
      });
      console.log(`... ✓ ${successCount}/${locks.length} images`);
    } else {
      console.log(`... ✗ FAILED (no images downloaded)`);
    }
  }

  console.log('\n✅  Done!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
