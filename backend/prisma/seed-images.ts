/**
 * seed-images.ts
 *
 * Attaches the local curated image set to the seeded records, matching folders
 * to rows by name:
 *
 *   <SOURCE>/Users/<Full Name>/<file>             -> User.image
 *   <SOURCE>/Stores/<Store>/<Store> logo.<ext>    -> Store.logoUrl
 *   <SOURCE>/Stores/<Store>/<Store> banner.<ext>  -> Store.thumbnailUrl
 *   <SOURCE>/Stores/<Store>/<Product>/<...imgN>   -> ProductImage rows (img1 = thumbnail)
 *
 * Files are copied into the served uploads tree (UPLOAD_DIR/{users,stores,products})
 * and referenced by their public "/uploads/..." path. Idempotent: each run wipes
 * the previously attached "seed-" files and rebuilds every record's image set.
 *
 * The source defaults to prisma/seed-assets (a local, git-ignored copy of the
 * curated Stores/ and Users/ folders); override with SEED_IMAGES_DIR.
 *
 * Run from backend/:
 *   DB_PASSWORD=root npx tsx prisma/seed-images.ts
 */

import 'dotenv/config';
import { promises as fs } from 'fs';
import * as path from 'path';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { buildDatabaseUrl } from '../src/common/database-url';

const SOURCE_DIR =
  process.env.SEED_IMAGES_DIR ?? path.join(__dirname, 'seed-assets');
const UPLOAD_DIR = process.env.UPLOAD_DIR ?? './uploads';

const slugify = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const extOf = (file: string): string => path.extname(file).toLowerCase();

/** Order images by the number in "imgN"; files without it sort first. */
const imageOrder = (file: string): number => {
  const m = file.match(/img(\d+)/i);
  return m ? parseInt(m[1], 10) : 0;
};

async function listFiles(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  return entries.filter((e) => e.isFile()).map((e) => e.name);
}

async function listDirs(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  return entries.filter((e) => e.isDirectory()).map((e) => e.name);
}

/** Copy a source file into UPLOAD_DIR/<sub>/<name>, return its public URL. */
async function place(
  srcPath: string,
  sub: string,
  name: string,
): Promise<string> {
  const destDir = path.join(process.cwd(), UPLOAD_DIR, sub);
  await fs.mkdir(destDir, { recursive: true });
  await fs.copyFile(srcPath, path.join(destDir, name));
  return `/uploads/${sub}/${name}`;
}

/** Remove previously generated files so re-runs start clean. */
async function clearUploads(): Promise<void> {
  const targets: Array<[string, RegExp]> = [
    ['users', /^seed-/],
    ['stores', /^seed-/],
    // "product-" clears images left by the older loremflickr seed script.
    ['products', /^(seed-|product-)/],
  ];
  for (const [sub, pattern] of targets) {
    const dir = path.join(process.cwd(), UPLOAD_DIR, sub);
    let files: string[] = [];
    try {
      files = await listFiles(dir);
    } catch {
      continue;
    }
    for (const f of files) {
      if (pattern.test(f)) await fs.unlink(path.join(dir, f));
    }
  }
}

async function attachAvatars(prisma: PrismaClient): Promise<number> {
  const usersDir = path.join(SOURCE_DIR, 'Users');
  let count = 0;
  for (const name of await listDirs(usersDir)) {
    const files = await listFiles(path.join(usersDir, name));
    if (files.length === 0) continue;
    const user = await prisma.user.findFirst({
      where: { name },
      select: { id: true },
    });
    if (!user) {
      console.warn(`  ! no user named "${name}" — skipping avatar`);
      continue;
    }
    const file = files[0];
    const url = await place(
      path.join(usersDir, name, file),
      'users',
      `seed-user-${slugify(name)}${extOf(file)}`,
    );
    await prisma.user.update({ where: { id: user.id }, data: { image: url } });
    count++;
  }
  return count;
}

async function attachStoreImages(
  prisma: PrismaClient,
  storeDir: string,
  storeId: number,
  slug: string,
): Promise<void> {
  const topFiles = await listFiles(storeDir);
  const logo = topFiles.find((f) => /logo/i.test(f));
  const banner = topFiles.find((f) => /banner/i.test(f));
  const data: { logoUrl?: string; thumbnailUrl?: string } = {};
  if (logo) {
    data.logoUrl = await place(
      path.join(storeDir, logo),
      'stores',
      `seed-store-${slug}-logo${extOf(logo)}`,
    );
  }
  if (banner) {
    data.thumbnailUrl = await place(
      path.join(storeDir, banner),
      'stores',
      `seed-store-${slug}-banner${extOf(banner)}`,
    );
  }
  if (Object.keys(data).length > 0) {
    await prisma.store.update({ where: { id: storeId }, data });
  }
}

async function attachProductImages(
  prisma: PrismaClient,
  productDir: string,
  productName: string,
  productId: number,
  storeSlug: string,
): Promise<number> {
  const files = (await listFiles(productDir)).sort(
    (a, b) => imageOrder(a) - imageOrder(b) || a.localeCompare(b),
  );
  if (files.length === 0) return 0;

  // Idempotent: drop the thumbnail link, then this product's existing images.
  await prisma.product.update({
    where: { id: productId },
    data: { thumbnailId: null },
  });
  await prisma.productImage.deleteMany({ where: { productId } });

  const productSlug = slugify(productName);
  let thumbnailId: number | null = null;
  let n = 0;
  for (const file of files) {
    n++;
    const url = await place(
      path.join(productDir, file),
      'products',
      `seed-prod-${storeSlug}-${productSlug}-${n}${extOf(file)}`,
    );
    const image = await prisma.productImage.create({
      data: { url, alt: productName, productId },
    });
    if (thumbnailId === null) thumbnailId = image.id;
  }
  if (thumbnailId !== null) {
    await prisma.product.update({
      where: { id: productId },
      data: { thumbnailId },
    });
  }
  return n;
}

export async function attachSeedImages(prisma: PrismaClient): Promise<void> {
  try {
    await fs.access(path.join(SOURCE_DIR, 'Stores'));
  } catch {
    console.log(
      `  Seed image source not found at ${SOURCE_DIR} — skipping image attach.`,
    );
    return;
  }

  await clearUploads();

  const avatarCount = await attachAvatars(prisma);
  console.log(`  Avatars attached to ${avatarCount} users`);

  const storesDir = path.join(SOURCE_DIR, 'Stores');
  let storeCount = 0;
  let productCount = 0;
  let imageCount = 0;
  for (const storeName of await listDirs(storesDir)) {
    const store = await prisma.store.findFirst({
      where: { name: storeName },
      select: { id: true },
    });
    if (!store) {
      console.warn(`  ! no store named "${storeName}" — skipping`);
      continue;
    }
    const storeDir = path.join(storesDir, storeName);
    const slug = slugify(storeName);
    await attachStoreImages(prisma, storeDir, store.id, slug);
    storeCount++;

    for (const productName of await listDirs(storeDir)) {
      const product = await prisma.product.findFirst({
        where: { name: productName, storeId: store.id },
        select: { id: true },
      });
      if (!product) {
        console.warn(
          `  ! no product "${storeName} / ${productName}" — skipping`,
        );
        continue;
      }
      const added = await attachProductImages(
        prisma,
        path.join(storeDir, productName),
        productName,
        product.id,
        slug,
      );
      if (added > 0) {
        productCount++;
        imageCount += added;
      }
    }
  }
  console.log(`  Logos and banners attached to ${storeCount} stores`);
  console.log(
    `  ${imageCount} product images attached across ${productCount} products`,
  );
}

async function main(): Promise<void> {
  const adapter = new PrismaMariaDb(buildDatabaseUrl());
  const prisma = new PrismaClient({ adapter });
  try {
    console.log(`Attaching seed images from ${SOURCE_DIR} ...`);
    await attachSeedImages(prisma);
    console.log('Done.');
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
