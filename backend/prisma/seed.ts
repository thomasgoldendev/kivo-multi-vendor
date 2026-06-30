import 'dotenv/config';
import { Prisma, PrismaClient } from '../src/generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { hashPassword } from 'better-auth/crypto';
import { randomUUID } from 'crypto';
import { buildDatabaseUrl } from '../src/common/database-url';
import { PRESETS } from '../src/common/customization/presets';
import { attachSeedImages } from './seed-images';

const adapter = new PrismaMariaDb(buildDatabaseUrl());
const prisma = new PrismaClient({ adapter });

/** Cast a v2 customization object to the Prisma JSON column input type. */
const asJson = (c: unknown): Prisma.InputJsonValue =>
  c as Prisma.InputJsonValue;

// Per-user credentials: the password and login email are both derived from the
// user's first name (e.g. "Nora Hassan" -> password "nora12345", email
// "nora@example.com"). First names are unique across the seed so passwords are
// distinct. The admin is the exception — it uses the deployment's ADMIN_* env.
const firstNameOf = (fullName: string): string =>
  fullName
    .split(' ')[0]
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
const passwordFor = (fullName: string): string =>
  `${firstNameOf(fullName)}12345`;
const emailFor = (fullName: string): string =>
  `${firstNameOf(fullName)}@example.com`;

const round2 = (n: number): number => Math.round(n * 100) / 100;
const slugify = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

// ── Fields (each maps to a Category with subcategories + a small catalog) ──────
// Stores are placed in these fields; a few fields hold two stores so they carry
// the SAME items at different prices (the "better deal" case).
interface CatalogItem {
  name: string;
  sub: string;
  price: number; // baseline display price before the per-store multiplier
}
interface FieldDef {
  category: string;
  subcategories: string[];
  catalog: CatalogItem[];
}

const FIELDS: Record<string, FieldDef> = {
  Electronics: {
    category: 'Electronics',
    subcategories: ['Audio', 'Computers', 'Mobile', 'Accessories'],
    catalog: [
      { name: 'Wireless Earbuds', sub: 'Audio', price: 59 },
      { name: 'Bluetooth Speaker', sub: 'Audio', price: 39 },
      { name: '15" Laptop', sub: 'Computers', price: 749 },
      { name: 'Mechanical Keyboard', sub: 'Accessories', price: 89 },
      { name: 'USB-C Fast Charger', sub: 'Accessories', price: 24 },
      { name: 'Smartphone Stand', sub: 'Mobile', price: 14 },
    ],
  },
  Groceries: {
    category: 'Groceries & Gourmet Food',
    subcategories: ['Pantry', 'Beverages', 'Snacks', 'Bakery'],
    catalog: [
      { name: 'Organic Olive Oil', sub: 'Pantry', price: 16 },
      { name: 'Arabica Coffee Beans', sub: 'Beverages', price: 19 },
      { name: 'Dark Chocolate Bar', sub: 'Snacks', price: 4 },
      { name: 'Sourdough Loaf', sub: 'Bakery', price: 6 },
      { name: 'Wildflower Honey', sub: 'Pantry', price: 12 },
      { name: 'Green Tea Box', sub: 'Beverages', price: 9 },
    ],
  },
  Toys: {
    category: 'Toys & Games',
    subcategories: ['Building', 'Board Games', 'Plush', 'Outdoor'],
    catalog: [
      { name: 'Building Blocks Set', sub: 'Building', price: 29 },
      { name: 'Strategy Board Game', sub: 'Board Games', price: 34 },
      { name: 'Plush Teddy Bear', sub: 'Plush', price: 19 },
      { name: 'Remote Control Car', sub: 'Outdoor', price: 39 },
      { name: 'Wooden Puzzle', sub: 'Building', price: 14 },
      { name: 'Jump Rope', sub: 'Outdoor', price: 7 },
    ],
  },
  Fishing: {
    category: 'Fishing & Outdoors',
    subcategories: ['Rods & Reels', 'Lures', 'Tackle', 'Camping'],
    catalog: [
      { name: 'Spinning Fishing Rod', sub: 'Rods & Reels', price: 49 },
      { name: 'Baitcasting Reel', sub: 'Rods & Reels', price: 69 },
      { name: 'Soft Plastic Lure Pack', sub: 'Lures', price: 12 },
      { name: 'Tackle Box', sub: 'Tackle', price: 24 },
      { name: 'Braided Fishing Line', sub: 'Tackle', price: 9 },
      { name: 'Folding Camp Chair', sub: 'Camping', price: 29 },
    ],
  },
  Beauty: {
    category: 'Beauty & Personal Care',
    subcategories: ['Skincare', 'Haircare', 'Fragrance', 'Tools'],
    catalog: [
      { name: 'Vitamin C Serum', sub: 'Skincare', price: 22 },
      { name: 'Argan Hair Oil', sub: 'Haircare', price: 17 },
      { name: 'Eau de Parfum', sub: 'Fragrance', price: 45 },
      { name: 'Gentle Facial Cleanser', sub: 'Skincare', price: 13 },
      { name: 'Ionic Hair Dryer', sub: 'Tools', price: 39 },
      { name: 'Makeup Brush Set', sub: 'Tools', price: 24 },
    ],
  },
  Home: {
    category: 'Home & Kitchen',
    subcategories: ['Cookware', 'Dining', 'Storage', 'Decor'],
    catalog: [
      { name: 'Non-Stick Fry Pan', sub: 'Cookware', price: 27 },
      { name: "Chef's Knife", sub: 'Cookware', price: 34 },
      { name: 'Ceramic Dinner Set', sub: 'Dining', price: 49 },
      { name: 'Glass Storage Jars', sub: 'Storage', price: 19 },
      { name: 'Scented Candle', sub: 'Decor', price: 12 },
      { name: 'Woven Throw Blanket', sub: 'Decor', price: 24 },
    ],
  },
  Books: {
    category: 'Books & Stationery',
    subcategories: ['Fiction', 'Non-Fiction', 'Notebooks', 'Writing'],
    catalog: [
      { name: 'Bestselling Novel', sub: 'Fiction', price: 14 },
      { name: 'Productivity Guide', sub: 'Non-Fiction', price: 18 },
      { name: 'Leather Journal', sub: 'Notebooks', price: 16 },
      { name: 'Fountain Pen', sub: 'Writing', price: 22 },
      { name: 'Hardcover Sketchbook', sub: 'Notebooks', price: 11 },
      { name: 'Sticky Notes Pack', sub: 'Writing', price: 5 },
    ],
  },
  Fashion: {
    category: 'Fashion & Apparel',
    subcategories: ['Men', 'Women', 'Footwear', 'Accessories'],
    catalog: [
      { name: 'Cotton T-Shirt', sub: 'Men', price: 15 },
      { name: 'Denim Jacket', sub: 'Women', price: 49 },
      { name: 'Running Sneakers', sub: 'Footwear', price: 59 },
      { name: 'Leather Belt', sub: 'Accessories', price: 22 },
      { name: 'Wool Scarf', sub: 'Accessories', price: 18 },
      { name: 'Summer Dress', sub: 'Women', price: 39 },
    ],
  },
  Sports: {
    category: 'Sports & Fitness',
    subcategories: ['Strength', 'Cardio', 'Yoga', 'Apparel'],
    catalog: [
      { name: 'Adjustable Dumbbell', sub: 'Strength', price: 79 },
      { name: 'Yoga Mat', sub: 'Yoga', price: 24 },
      { name: 'Speed Jump Rope', sub: 'Cardio', price: 12 },
      { name: 'Resistance Bands Set', sub: 'Strength', price: 19 },
      { name: 'Foam Roller', sub: 'Yoga', price: 22 },
      { name: 'Compression Leggings', sub: 'Apparel', price: 29 },
    ],
  },
  Garden: {
    category: 'Garden & Plants',
    subcategories: ['Plants', 'Tools', 'Pots', 'Care'],
    catalog: [
      { name: 'Indoor Succulent', sub: 'Plants', price: 9 },
      { name: 'Pruning Shears', sub: 'Tools', price: 17 },
      { name: 'Ceramic Plant Pot', sub: 'Pots', price: 14 },
      { name: 'Organic Fertilizer', sub: 'Care', price: 11 },
      { name: 'Watering Can', sub: 'Tools', price: 13 },
      { name: 'Hanging Planter', sub: 'Pots', price: 19 },
    ],
  },
  Automotive: {
    category: 'Automotive',
    subcategories: ['Car Care', 'Accessories', 'Tools', 'Electronics'],
    catalog: [
      { name: 'Car Wash Shampoo', sub: 'Car Care', price: 12 },
      { name: 'Microfiber Towel Pack', sub: 'Car Care', price: 14 },
      { name: 'Phone Car Mount', sub: 'Accessories', price: 16 },
      { name: 'Tire Pressure Gauge', sub: 'Tools', price: 9 },
      { name: 'Portable Jump Starter', sub: 'Electronics', price: 69 },
      { name: 'Dash Cam', sub: 'Electronics', price: 59 },
    ],
  },
};

// ── Users ──────────────────────────────────────────────────────────────────
// 15 sellers + 5 customers = 20 users. The admin is created separately from the
// deployment's ADMIN_* env. `key` is the internal owner reference used by STORES
// (it matches each seller's first name, which also drives email and password).
interface SellerDef {
  key: string;
  name: string;
  premium: boolean;
}
// Premium sellers own more than one store; free sellers own exactly one (the
// free tier is capped at a single store).
const SELLERS: SellerDef[] = [
  { key: 'nora', name: 'Nora Hassan', premium: true },
  { key: 'karim', name: 'Karim Haddad', premium: true },
  { key: 'sophie', name: 'Sophie Laurent', premium: true },
  { key: 'diego', name: 'Diego Fernandez', premium: true },
  { key: 'tom', name: 'Tom Becker', premium: false },
  { key: 'aicha', name: 'Aicha Bouzid', premium: false },
  { key: 'mei', name: 'Mei Lin', premium: false },
  { key: 'yusuf', name: 'Yusuf Demir', premium: false },
  { key: 'hannah', name: 'Hannah Schmidt', premium: false },
  { key: 'liam', name: 'Liam Connor', premium: false },
  { key: 'omar', name: 'Omar Farouk', premium: false },
  { key: 'chloe', name: 'Chloe Dubois', premium: false },
  { key: 'daniel', name: 'Daniel Kim', premium: false },
  { key: 'layla', name: 'Layla Ahmed', premium: false },
  { key: 'lucas', name: 'Lucas Martin', premium: false },
];

const CUSTOMER_NAMES = [
  'Ava Thompson',
  'Noah Williams',
  'Mia Garcia',
  'Ethan Patel',
  'Zoe Andersson',
];

// ── Stores (20) ──────────────────────────────────────────────────────────────
// 9 premium-owned stores (the 4 premium sellers own 3/2/2/2) + 11 free-owned
// stores (one each). Premium stores carry more than 10 products; free stores 10
// or fewer. Most fields hold two stores that share items at different prices via
// `mult`, which powers the "better deal" product suggestions.
interface StoreCfg {
  name: string;
  field: keyof typeof FIELDS;
  owner: string;
  count: number;
  mult: number;
  template: 'DEFAULT' | 'MINIMAL' | 'MODERN' | 'CLASSIC';
}
const STORES: StoreCfg[] = [
  // Premium sellers — multiple stores each.
  {
    name: 'VoltEdge Tech',
    field: 'Electronics',
    owner: 'nora',
    count: 12,
    mult: 1.0,
    template: 'MODERN',
  },
  {
    name: 'DeepCast Outfitters',
    field: 'Fishing',
    owner: 'nora',
    count: 11,
    mult: 1.05,
    template: 'MODERN',
  },
  {
    name: 'Lumina Beauty',
    field: 'Beauty',
    owner: 'nora',
    count: 11,
    mult: 1.0,
    template: 'MINIMAL',
  },
  {
    name: 'WonderToys',
    field: 'Toys',
    owner: 'karim',
    count: 12,
    mult: 0.95,
    template: 'MODERN',
  },
  {
    name: 'HearthHome',
    field: 'Home',
    owner: 'karim',
    count: 12,
    mult: 1.0,
    template: 'MODERN',
  },
  {
    name: 'PageTurner Books',
    field: 'Books',
    owner: 'sophie',
    count: 11,
    mult: 1.0,
    template: 'CLASSIC',
  },
  {
    name: 'Urban Thread',
    field: 'Fashion',
    owner: 'sophie',
    count: 12,
    mult: 1.0,
    template: 'MODERN',
  },
  {
    name: 'PeakFit Gym',
    field: 'Sports',
    owner: 'diego',
    count: 11,
    mult: 1.0,
    template: 'MODERN',
  },
  {
    name: 'AutoCare Hub',
    field: 'Automotive',
    owner: 'diego',
    count: 11,
    mult: 1.0,
    template: 'CLASSIC',
  },
  // Free sellers — a single store each.
  {
    name: 'PlugPoint Tech',
    field: 'Electronics',
    owner: 'tom',
    count: 8,
    mult: 0.85,
    template: 'CLASSIC',
  },
  {
    name: 'Daily Grocer',
    field: 'Groceries',
    owner: 'aicha',
    count: 8,
    mult: 0.9,
    template: 'CLASSIC',
  },
  {
    name: 'Riverside Tackle',
    field: 'Fishing',
    owner: 'mei',
    count: 8,
    mult: 0.9,
    template: 'CLASSIC',
  },
  {
    name: 'IronWorks Fitness',
    field: 'Sports',
    owner: 'yusuf',
    count: 9,
    mult: 1.0,
    template: 'CLASSIC',
  },
  {
    name: 'GreenThumb Garden',
    field: 'Garden',
    owner: 'hannah',
    count: 7,
    mult: 1.0,
    template: 'DEFAULT',
  },
  {
    name: 'RoadReady Auto',
    field: 'Automotive',
    owner: 'liam',
    count: 8,
    mult: 0.95,
    template: 'CLASSIC',
  },
  {
    name: 'Harvest Pantry',
    field: 'Groceries',
    owner: 'omar',
    count: 8,
    mult: 1.0,
    template: 'DEFAULT',
  },
  {
    name: 'GlowRoom Beauty',
    field: 'Beauty',
    owner: 'chloe',
    count: 9,
    mult: 0.95,
    template: 'MINIMAL',
  },
  {
    name: 'PlayBox',
    field: 'Toys',
    owner: 'daniel',
    count: 8,
    mult: 1.1,
    template: 'DEFAULT',
  },
  {
    name: 'Cozy Corner Home',
    field: 'Home',
    owner: 'layla',
    count: 8,
    mult: 0.9,
    template: 'CLASSIC',
  },
  {
    name: 'Chapter & Verse',
    field: 'Books',
    owner: 'lucas',
    count: 8,
    mult: 0.95,
    template: 'DEFAULT',
  },
];

const TAG_POOL = [
  'Premium',
  'Best Seller',
  'New Arrival',
  'Eco-Friendly',
  'Durable',
  'Top Rated',
  'Budget-Friendly',
  'Gift Idea',
  'Imported',
  'Handmade',
  'Limited Edition',
  'Great Value',
];

// Round-1+ variant suffixes used when a store needs more products than the
// field's base catalog has, so larger (premium) stores stay distinct.
const VARIANTS = ['Pro', 'Max', 'Plus', 'Lite', 'Mini', 'Deluxe'];

const hashStr = (s: string): number =>
  [...s].reduce((acc, c) => acc + c.charCodeAt(0), 0);

async function clearExistingData(): Promise<void> {
  // Break the Product <-> ProductImage thumbnail cycle, then delete in FK order.
  await prisma.product.updateMany({ data: { thumbnailId: null } });
  await prisma.orderItems.deleteMany();
  await prisma.order.deleteMany();
  await prisma.featuredProduct.deleteMany();
  await prisma.featuredStore.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.storeStatusLog.deleteMany();
  await prisma.store.deleteMany();
  await prisma.subcategory.deleteMany();
  await prisma.category.deleteMany();
  await prisma.productTag.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.sellerApplication.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();
}

async function main() {
  console.log('Seeding database...');
  await clearExistingData();
  console.log('  Cleared existing data');

  const now = new Date();

  // ── Admin (credentials come from the deployment's ADMIN_* env) ───────
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminName = process.env.ADMIN_NAME;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminName || !adminPassword) {
    throw new Error(
      'ADMIN_EMAIL, ADMIN_NAME and ADMIN_PASSWORD must be set to seed the admin account',
    );
  }

  // Collect (userId -> plaintext password) so each account gets its own hash.
  const credentials: { userId: string; password: string }[] = [];

  const adminId = randomUUID();
  await prisma.user.create({
    data: {
      id: adminId,
      name: adminName,
      email: adminEmail,
      emailVerified: true,
      role: 'ADMIN',
    },
  });
  credentials.push({ userId: adminId, password: adminPassword });

  // ── Sellers (4 premium with multiple stores, 11 free with one) ───────
  const sellerIdByKey: Record<string, string> = {};
  for (const s of SELLERS) {
    const id = randomUUID();
    sellerIdByKey[s.key] = id;
    await prisma.user.create({
      data: {
        id,
        name: s.name,
        email: emailFor(s.name),
        emailVerified: true,
        role: 'SELLER',
        isPremium: s.premium,
        premiumExpiresAt: s.premium
          ? new Date(Date.now() + 1000 * 60 * 60 * 24 * 365)
          : null,
      },
    });
    credentials.push({ userId: id, password: passwordFor(s.name) });
  }

  // ── Customers ─────────────────────────────────────────────────────────
  const customerIds: string[] = [];
  for (const name of CUSTOMER_NAMES) {
    const id = randomUUID();
    customerIds.push(id);
    await prisma.user.create({
      data: {
        id,
        name,
        email: emailFor(name),
        emailVerified: true,
        role: 'CUSTOMER',
      },
    });
    credentials.push({ userId: id, password: passwordFor(name) });
  }

  console.log(
    `  Created ${credentials.length} users (1 admin, ${SELLERS.length} sellers, ${CUSTOMER_NAMES.length} customers)`,
  );

  // ── BetterAuth credential accounts (one hashed password per user) ────
  // Hash sequentially: 20+ concurrent scrypt hashes spike CPU/memory enough to
  // disrupt a small (2 vCPU / 2 GB) host.
  for (const { userId, password } of credentials) {
    await prisma.account.create({
      data: {
        id: randomUUID(),
        accountId: userId,
        providerId: 'credential',
        userId,
        password: await hashPassword(password),
        createdAt: now,
        updatedAt: now,
      },
    });
  }
  console.log(`  Created ${credentials.length} auth accounts`);

  // ── Categories & Subcategories (one per field) ──────────────────────
  const subIdByField: Record<string, Record<string, number>> = {};
  for (const [fieldKey, field] of Object.entries(FIELDS)) {
    const category = await prisma.category.create({
      data: {
        name: field.category,
        subcategories: {
          create: field.subcategories.map((name) => ({ name })),
        },
      },
      include: { subcategories: true },
    });
    subIdByField[fieldKey] = Object.fromEntries(
      category.subcategories.map((s) => [s.name, s.id]),
    );
  }
  console.log(
    `  Created ${Object.keys(FIELDS).length} fields (categories) with subcategories`,
  );

  // ── Tags ─────────────────────────────────────────────────────────────
  const tagIdByName: Record<string, number> = {};
  await Promise.all(
    TAG_POOL.map(async (name) => {
      const t = await prisma.productTag.create({ data: { name } });
      tagIdByName[name] = t.id;
    }),
  );
  // Two tags per product; the first is fixed per subcategory so same-subcategory
  // items share a tag (powers the tag-overlap alternative suggestions).
  const tagsForProduct = (subName: string, idx: number) => {
    const a = TAG_POOL[hashStr(subName) % TAG_POOL.length];
    const b = TAG_POOL[(hashStr(subName) + 1 + idx) % TAG_POOL.length];
    const names = a === b ? [a] : [a, b];
    return { connect: names.map((n) => ({ id: tagIdByName[n] })) };
  };
  console.log(`  Created ${TAG_POOL.length} product tags`);

  // ── Stores ───────────────────────────────────────────────────────────
  interface SeededStore {
    id: number;
    cfg: StoreCfg;
  }
  const stores: SeededStore[] = [];
  for (const cfg of STORES) {
    const store = await prisma.store.create({
      data: {
        name: cfg.name,
        slug: slugify(cfg.name),
        description: `${cfg.name} — your destination for ${FIELDS[cfg.field].category.toLowerCase()}. Curated, quality products at fair prices.`,
        currentStatus: 'ACTIVE',
        template: cfg.template,
        customization: asJson(PRESETS[cfg.template]),
        userId: sellerIdByKey[cfg.owner],
      },
    });
    stores.push({ id: store.id, cfg });

    await prisma.storeStatusLog.create({
      data: {
        storeId: store.id,
        status: 'PENDING',
        title: 'Store submitted for review',
        description: 'Store application received and awaiting admin review.',
        isResolved: true,
        resolvedAt: now,
      },
    });
    await prisma.storeStatusLog.create({
      data: {
        storeId: store.id,
        status: 'ACTIVE',
        reason: 'STORE_ACTIVATION',
        title: 'Store approved',
        description: 'Store has been reviewed and approved by the admin team.',
        isResolved: true,
        resolvedAt: now,
      },
    });
  }
  console.log(`  Created ${stores.length} stores (+ status logs)`);

  // ── Products ───────────────────────────────────────────────────────────
  interface SeededProduct {
    id: number;
    name: string;
    displayPrice: number;
    storeId: number;
  }
  const productsByStore: Record<number, SeededProduct[]> = {};
  let productTotal = 0;

  for (const { id: storeId, cfg } of stores) {
    const field = FIELDS[cfg.field];
    const subId = subIdByField[cfg.field];
    const created: SeededProduct[] = [];

    for (let i = 0; i < cfg.count; i++) {
      const base = field.catalog[i % field.catalog.length];
      const round = Math.floor(i / field.catalog.length);
      const name =
        round === 0
          ? base.name
          : `${base.name} ${VARIANTS[(round - 1) % VARIANTS.length]}`;
      const tierMul = 1 + round * 0.4;
      const displayPrice = round2(base.price * cfg.mult * tierMul);
      const price = round2(displayPrice * 0.78);

      const product = await prisma.product.create({
        data: {
          name,
          description: `${name} available at ${cfg.name}. Dependable ${field.category.toLowerCase()} at a fair price.`,
          price,
          displayPrice,
          stock: 25 + ((i * 17 + storeId * 7) % 175),
          status: 'AVAILABLE',
          verificationStatus: 'APPROVED',
          adminReviewed: true,
          storeId,
          subcategoryId: subId[base.sub],
          tags: tagsForProduct(base.sub, i),
        },
      });
      created.push({
        id: product.id,
        name,
        displayPrice,
        storeId,
      });
    }
    productsByStore[storeId] = created;
    productTotal += created.length;
  }
  console.log(
    `  Created ${productTotal} products across ${stores.length} stores`,
  );

  // ── Orders (a few per customer, for order history / recommendations) ──
  let orderCount = 0;
  for (let i = 0; i < 8; i++) {
    const customerId = customerIds[i % customerIds.length];
    const store = stores[i % stores.length];
    const storeProducts = productsByStore[store.id];
    if (!storeProducts || storeProducts.length === 0) continue;

    const picked = [
      storeProducts[i % storeProducts.length],
      storeProducts[(i + 1) % storeProducts.length],
    ];
    const items = picked.map((p) => ({
      productId: p.id,
      quantity: 1 + (i % 2),
      unitPrice: p.displayPrice,
      subtotal: round2(p.displayPrice * (1 + (i % 2))),
    }));
    const total = round2(items.reduce((sum, it) => sum + it.subtotal, 0));

    await prisma.order.create({
      data: {
        userId: customerId,
        storeId: store.id,
        status: i % 3 === 0 ? 'DELIVERED' : i % 3 === 1 ? 'SHIPPED' : 'PENDING',
        city: 'Tunis',
        state: 'Tunis',
        country: 'Tunisia',
        zipCode: '1000',
        streetAddress: `${10 + i} Avenue Habib Bourguiba`,
        totalAmount: total,
        orderItems: { create: items },
      },
    });
    orderCount++;
  }
  console.log(`  Created ${orderCount} orders with items`);

  // ── Featured products & stores (homepage) ──────────────────────────────
  const featuredProductIds = stores
    .slice(0, 6)
    .map((s) => productsByStore[s.id]?.[0]?.id)
    .filter((id): id is number => typeof id === 'number');
  await Promise.all(
    featuredProductIds.map((productId, idx) =>
      prisma.featuredProduct.create({
        data: { productId, position: idx + 1 },
      }),
    ),
  );
  await Promise.all(
    stores.slice(0, 4).map((s, idx) =>
      prisma.featuredStore.create({
        data: { storeId: s.id, position: idx + 1 },
      }),
    ),
  );
  console.log('  Created featured products and stores');

  // ── Curated images (avatars, store logos/banners, product images) ──────
  console.log('  Attaching curated images...');
  await attachSeedImages(prisma);

  console.log('\nSeed completed successfully!');
  console.log('\nLogin credentials (password = first name + "12345"):');
  console.log('   -- Admin (from ADMIN_* env) --');
  console.log(`   ${adminEmail}`);
  console.log('   -- Premium sellers (multiple stores) --');
  SELLERS.filter((s) => s.premium).forEach((s) =>
    console.log(`   ${emailFor(s.name)}  /  ${passwordFor(s.name)}`),
  );
  console.log('   -- Free sellers (single store) --');
  SELLERS.filter((s) => !s.premium).forEach((s) =>
    console.log(`   ${emailFor(s.name)}  /  ${passwordFor(s.name)}`),
  );
  console.log('   -- Customers --');
  CUSTOMER_NAMES.forEach((name) =>
    console.log(`   ${emailFor(name)}  /  ${passwordFor(name)}`),
  );
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
