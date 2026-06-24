import 'dotenv/config';
import { Prisma, PrismaClient } from '../src/generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { hashPassword } from 'better-auth/crypto';
import { randomUUID } from 'crypto';
import { buildDatabaseUrl } from '../src/common/database-url';
import { PRESETS } from '../src/common/customization/presets';

const adapter = new PrismaMariaDb(buildDatabaseUrl());
const prisma = new PrismaClient({ adapter });

/** Cast a v2 customization object to the Prisma JSON column input type. */
const asJson = (c: unknown): Prisma.InputJsonValue => c as Prisma.InputJsonValue;

const PLAIN_PASSWORD = 'user12345';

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
interface SellerDef {
  key: string;
  name: string;
  email: string;
  premium: boolean;
}
const SELLERS: SellerDef[] = [
  { key: 'p1', name: 'Nora El Amrani', email: 'nora@cheebo.app', premium: true },
  { key: 'p2', name: 'Karim Haddad', email: 'karim@cheebo.app', premium: true },
  { key: 'p3', name: 'Sophie Laurent', email: 'sophie@cheebo.app', premium: true },
  { key: 'f1', name: 'Tom Becker', email: 'tom@cheebo.app', premium: false },
  { key: 'f2', name: 'Aïcha Bouzid', email: 'aicha@cheebo.app', premium: false },
  { key: 'f3', name: 'Diego Fernández', email: 'diego@cheebo.app', premium: false },
  { key: 'f4', name: 'Mei Lin', email: 'mei@cheebo.app', premium: false },
  { key: 'f5', name: 'Yusuf Demir', email: 'yusuf@cheebo.app', premium: false },
  { key: 'f6', name: 'Hannah Schmidt', email: 'hannah@cheebo.app', premium: false },
  { key: 'f7', name: 'Liam O’Connor', email: 'liam@cheebo.app', premium: false },
];

const CUSTOMER_NAMES = [
  'Ava Thompson',
  'Noah Williams',
  'Mia Garcia',
  'Ethan Patel',
  'Layla Hassan',
  'Lucas Martin',
  'Zoe Andersson',
  'Omar Farouk',
  'Chloe Dubois',
  'Daniel Kim',
];

// ── Stores (15) ──────────────────────────────────────────────────────────────
// Premium-owned stores carry more than 10 products; free-owned stores 10 or
// fewer. Paired fields (Electronics, Groceries, Toys, Fishing) hold two stores
// that share items at different prices via `mult`.
interface StoreCfg {
  name: string;
  field: keyof typeof FIELDS;
  owner: string;
  count: number;
  mult: number;
  template: 'DEFAULT' | 'MINIMAL' | 'MODERN' | 'CLASSIC';
}
const STORES: StoreCfg[] = [
  { name: 'VoltEdge Electronics', field: 'Electronics', owner: 'p1', count: 12, mult: 1.0, template: 'MODERN' },
  { name: 'PlugPoint Tech', field: 'Electronics', owner: 'f1', count: 8, mult: 0.85, template: 'CLASSIC' },
  { name: 'Harvest Pantry', field: 'Groceries', owner: 'p1', count: 12, mult: 1.0, template: 'MINIMAL' },
  { name: 'Daily Grocer', field: 'Groceries', owner: 'f2', count: 8, mult: 0.9, template: 'CLASSIC' },
  { name: 'WonderToys', field: 'Toys', owner: 'p2', count: 12, mult: 0.95, template: 'MODERN' },
  { name: 'PlayBox', field: 'Toys', owner: 'f3', count: 8, mult: 1.1, template: 'DEFAULT' },
  { name: 'DeepCast Outfitters', field: 'Fishing', owner: 'p2', count: 11, mult: 1.05, template: 'MODERN' },
  { name: 'Riverside Tackle', field: 'Fishing', owner: 'f4', count: 8, mult: 0.9, template: 'CLASSIC' },
  { name: 'Lumina Beauty', field: 'Beauty', owner: 'p1', count: 11, mult: 1.0, template: 'MINIMAL' },
  { name: 'HearthHome', field: 'Home', owner: 'p2', count: 12, mult: 1.0, template: 'MODERN' },
  { name: 'PageTurner Books', field: 'Books', owner: 'p3', count: 11, mult: 1.0, template: 'CLASSIC' },
  { name: 'Urban Thread', field: 'Fashion', owner: 'p3', count: 12, mult: 1.0, template: 'MODERN' },
  { name: 'PeakFit Sports', field: 'Sports', owner: 'f5', count: 9, mult: 1.0, template: 'CLASSIC' },
  { name: 'GreenThumb Garden', field: 'Garden', owner: 'f6', count: 7, mult: 1.0, template: 'DEFAULT' },
  { name: 'AutoCare Hub', field: 'Automotive', owner: 'f7', count: 8, mult: 1.0, template: 'CLASSIC' },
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
  console.log('🌱 Seeding database...');
  await clearExistingData();
  console.log('  ✓ Cleared existing data');

  const PASSWORD_HASH = await hashPassword(PLAIN_PASSWORD);

  // ── Users ──────────────────────────────────────────────────────────
  const adminId = randomUUID();
  await prisma.user.create({
    data: {
      id: adminId,
      name: 'Admin',
      email: 'admin@cheebo.app',
      emailVerified: true,
      role: 'ADMIN',
      phone: '+216-50-000-000',
    },
  });

  const sellerIdByKey: Record<string, string> = {};
  for (const s of SELLERS) {
    const id = randomUUID();
    sellerIdByKey[s.key] = id;
    await prisma.user.create({
      data: {
        id,
        name: s.name,
        email: s.email,
        emailVerified: true,
        role: 'SELLER',
        isPremium: s.premium,
        premiumExpiresAt: s.premium
          ? new Date(Date.now() + 1000 * 60 * 60 * 24 * 365)
          : null,
      },
    });
  }

  const customerIds: string[] = [];
  for (let i = 0; i < CUSTOMER_NAMES.length; i++) {
    const id = randomUUID();
    customerIds.push(id);
    await prisma.user.create({
      data: {
        id,
        name: CUSTOMER_NAMES[i],
        email: `customer${i + 1}@cheebo.app`,
        emailVerified: true,
        role: 'CUSTOMER',
      },
    });
  }

  const allUserIds = [
    adminId,
    ...Object.values(sellerIdByKey),
    ...customerIds,
  ];
  console.log(`  ✓ Created ${allUserIds.length} users (1 admin, 10 sellers, 10 customers)`);

  // ── BetterAuth credential accounts (all share PLAIN_PASSWORD) ────────
  const now = new Date();
  await Promise.all(
    allUserIds.map((userId) =>
      prisma.account.create({
        data: {
          id: randomUUID(),
          accountId: userId,
          providerId: 'credential',
          userId,
          password: PASSWORD_HASH,
          createdAt: now,
          updatedAt: now,
        },
      }),
    ),
  );
  console.log(`  ✓ Created ${allUserIds.length} auth accounts`);

  // ── Categories & Subcategories (one per field) ──────────────────────
  const subIdByField: Record<string, Record<string, number>> = {};
  for (const [fieldKey, field] of Object.entries(FIELDS)) {
    const category = await prisma.category.create({
      data: {
        name: field.category,
        subcategories: { create: field.subcategories.map((name) => ({ name })) },
      },
      include: { subcategories: true },
    });
    subIdByField[fieldKey] = Object.fromEntries(
      category.subcategories.map((s) => [s.name, s.id]),
    );
  }
  console.log(`  ✓ Created ${Object.keys(FIELDS).length} fields (categories) with subcategories`);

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
  console.log(`  ✓ Created ${TAG_POOL.length} product tags`);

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
  console.log(`  ✓ Created ${stores.length} stores (+ status logs)`);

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
  console.log(`  ✓ Created ${productTotal} products across ${stores.length} stores`);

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
  console.log(`  ✓ Created ${orderCount} orders with items`);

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
  console.log('  ✓ Created featured products and stores');

  console.log('\n✅ Seed completed successfully!');
  console.log(`\n📋 Login credentials (all accounts use password "${PLAIN_PASSWORD}"):`);
  console.log('   ── Admin ──');
  console.log('   admin@cheebo.app');
  console.log('   ── Premium sellers (multiple stores, 10+ products) ──');
  SELLERS.filter((s) => s.premium).forEach((s) => console.log(`   ${s.email}`));
  console.log('   ── Free sellers (single store) ──');
  SELLERS.filter((s) => !s.premium).forEach((s) => console.log(`   ${s.email}`));
  console.log('   ── Customers ──');
  console.log('   customer1@cheebo.app … customer10@cheebo.app');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
