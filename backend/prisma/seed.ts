import 'dotenv/config';
import { Prisma, PrismaClient } from '../src/generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { hashPassword } from 'better-auth/crypto';
import { randomUUID } from 'crypto';
import { buildDatabaseUrl } from '../src/common/database-url';
import { PRESETS } from '../src/common/customization/presets';

const adapter = new PrismaMariaDb(buildDatabaseUrl());
const prisma = new PrismaClient({ adapter });

/** Cast a customization object to the Prisma JSON column input type. */
const asJson = (c: unknown): Prisma.InputJsonValue => c as Prisma.InputJsonValue;

const PLAIN_PASSWORD = 'Password123';

async function main() {
  console.log('🌱 Seeding database...');

  const PASSWORD_HASH = await hashPassword(PLAIN_PASSWORD);

  // ── Users ──────────────────────────────────────────────────────────
  const adminId = randomUUID();
  const sarahId = randomUUID();
  const jamesId = randomUUID();
  const emilyId = randomUUID();
  const marcusId = randomUUID();
  const oliviaId = randomUUID();

  const users = await Promise.all([
    prisma.user.create({
      data: {
        id: adminId,
        name: 'Admin',
        email: 'admin@cheebo.app',
        emailVerified: true,
        role: 'ADMIN',
        phone: '+1-555-000-0000',
      },
    }),
    prisma.user.create({
      data: {
        id: sarahId,
        name: 'Sarah Mitchell',
        email: 'sarah@example.com',
        emailVerified: true,
        role: 'SELLER',
        phone: '+1-555-100-0001',
        isPremium: true,
        premiumExpiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365),
      },
    }),
    prisma.user.create({
      data: {
        id: jamesId,
        name: 'James Rodriguez',
        email: 'james@example.com',
        emailVerified: true,
        role: 'SELLER',
        phone: '+1-555-200-0002',
      },
    }),
    prisma.user.create({
      data: {
        id: emilyId,
        name: 'Emily Chen',
        email: 'emily@example.com',
        emailVerified: true,
        role: 'SELLER',
        phone: '+1-555-300-0003',
      },
    }),
    prisma.user.create({
      data: {
        id: marcusId,
        name: 'Marcus Johnson',
        email: 'marcus@example.com',
        emailVerified: true,
        role: 'SELLER',
        phone: '+1-555-400-0004',
      },
    }),
    prisma.user.create({
      data: {
        id: oliviaId,
        name: 'Olivia Brown',
        email: 'olivia@example.com',
        emailVerified: true,
        role: 'SELLER',
        phone: '+1-555-500-0005',
      },
    }),
  ]);

  console.log(`  ✓ Created ${users.length} users`);

  // ── BetterAuth Accounts (credential provider) ─────────────────────
  const now = new Date();
  const accounts = await Promise.all(
    [adminId, sarahId, jamesId, emilyId, marcusId, oliviaId].map((userId) =>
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

  console.log(`  ✓ Created ${accounts.length} auth accounts`);

  // ── Stores ─────────────────────────────────────────────────────────
  const [
    pawsome,
    whiskersWags,
    aquaWorld,
    featheredFriends,
    happyTails,
    pocketPets,
    groomingDen,
  ] = await Promise.all([
    // Sarah's store (premium user → gets a premium template)
    prisma.store.create({
      data: {
        name: 'Pawsome Pet Foods',
        slug: 'pawsome-pet-foods',
        customization: asJson(PRESETS.MODERN),
        description:
          'Premium nutrition for your furry companions. We offer hand-picked, organic, and vet-approved meals for dogs and cats of all breeds and ages.',
        currentStatus: 'ACTIVE',
        template: 'MODERN',
        userId: sarahId,
      },
    }),
    // James's stores
    prisma.store.create({
      data: {
        name: 'Whiskers & Wags',
        slug: 'whiskers-and-wags',
        customization: asJson(PRESETS.CLASSIC),
        description:
          'Stylish accessories and cozy essentials for cats and dogs. From designer collars to plush beds, we make pets look and feel their best.',
        currentStatus: 'ACTIVE',
        userId: jamesId,
      },
    }),
    prisma.store.create({
      data: {
        name: 'Aqua World',
        slug: 'aqua-world',
        customization: asJson(PRESETS.CLASSIC),
        description:
          'Everything for the aquatic pet enthusiast. Tropical fish supplies, premium aquariums, live plants, and water care products.',
        currentStatus: 'ACTIVE',
        userId: jamesId,
      },
    }),
    // Emily's store
    prisma.store.create({
      data: {
        name: 'Feathered Friends',
        slug: 'feathered-friends',
        customization: asJson(PRESETS.CLASSIC),
        description:
          'Your one-stop shop for bird care. Quality seeds, spacious cages, enrichment toys, and health supplements for parrots, canaries, and more.',
        currentStatus: 'ACTIVE',
        userId: emilyId,
      },
    }),
    // Marcus's stores
    prisma.store.create({
      data: {
        name: 'Happy Tails Toys',
        slug: 'happy-tails-toys',
        customization: asJson(PRESETS.CLASSIC),
        description:
          'Fun, durable, and safe toys to keep your pets entertained for hours. Interactive puzzles, chew toys, feather wands, and more.',
        currentStatus: 'ACTIVE',
        userId: marcusId,
      },
    }),
    prisma.store.create({
      data: {
        name: 'Pocket Pets Paradise',
        slug: 'pocket-pets-paradise',
        customization: asJson(PRESETS.CLASSIC),
        description:
          'Specialized care supplies for hamsters, guinea pigs, rabbits, and ferrets. Cozy habitats, balanced diets, and enrichment essentials.',
        currentStatus: 'PENDING',
        userId: marcusId,
      },
    }),
    // Olivia's store
    prisma.store.create({
      data: {
        name: 'The Grooming Den',
        slug: 'the-grooming-den',
        customization: asJson(PRESETS.CLASSIC),
        description:
          'Professional-grade grooming tools and products for dogs, cats, and small animals. Shampoos, brushes, nail kits, and spa treatments.',
        currentStatus: 'ACTIVE',
        userId: oliviaId,
      },
    }),
  ]);

  console.log('  ✓ Created 7 stores');

  // ── Store Status Logs ──────────────────────────────────────────────
  const activeStores = [
    pawsome,
    whiskersWags,
    aquaWorld,
    featheredFriends,
    happyTails,
    groomingDen,
  ];

  await Promise.all([
    // All active stores get two logs: initial pending, then activation
    ...activeStores.flatMap((store) => [
      prisma.storeStatusLog.create({
        data: {
          storeId: store.id,
          status: 'PENDING',
          title: 'Store submitted for review',
          description: 'Store application received and awaiting admin review.',
          isResolved: true,
          resolvedAt: now,
        },
      }),
      prisma.storeStatusLog.create({
        data: {
          storeId: store.id,
          status: 'ACTIVE',
          reason: 'STORE_ACTIVATION',
          title: 'Store approved',
          description:
            'Store has been reviewed and approved by the admin team.',
          isResolved: true,
          resolvedAt: now,
        },
      }),
    ]),
    // Pocket Pets Paradise is still pending
    prisma.storeStatusLog.create({
      data: {
        storeId: pocketPets.id,
        status: 'PENDING',
        title: 'Store submitted for review',
        description: 'Store application received and awaiting admin review.',
        isResolved: false,
      },
    }),
  ]);

  console.log('  ✓ Created store status logs');

  // ── Categories & Subcategories ─────────────────────────────────────
  const [dogSupplies, catSupplies, birdSupplies, fishAquatics, smallAnimals] =
    await Promise.all([
      prisma.category.create({
        data: {
          name: 'Dog Supplies',
          subcategories: {
            create: [
              { name: 'Dog Food' },
              { name: 'Dog Toys' },
              { name: 'Dog Accessories' },
              { name: 'Dog Grooming' },
              { name: 'Dog Health' },
            ],
          },
        },
        include: { subcategories: true },
      }),
      prisma.category.create({
        data: {
          name: 'Cat Supplies',
          subcategories: {
            create: [
              { name: 'Cat Food' },
              { name: 'Cat Toys' },
              { name: 'Cat Accessories' },
              { name: 'Cat Grooming' },
              { name: 'Cat Health' },
            ],
          },
        },
        include: { subcategories: true },
      }),
      prisma.category.create({
        data: {
          name: 'Bird Supplies',
          subcategories: {
            create: [
              { name: 'Bird Food' },
              { name: 'Cages & Aviaries' },
              { name: 'Bird Toys' },
              { name: 'Bird Health' },
            ],
          },
        },
        include: { subcategories: true },
      }),
      prisma.category.create({
        data: {
          name: 'Fish & Aquatics',
          subcategories: {
            create: [
              { name: 'Fish Food' },
              { name: 'Aquariums & Tanks' },
              { name: 'Aquarium Decorations' },
              { name: 'Water Care' },
            ],
          },
        },
        include: { subcategories: true },
      }),
      prisma.category.create({
        data: {
          name: 'Small Animals',
          subcategories: {
            create: [
              { name: 'Small Animal Food' },
              { name: 'Habitats & Cages' },
              { name: 'Small Animal Toys' },
            ],
          },
        },
        include: { subcategories: true },
      }),
    ]);

  console.log('  ✓ Created 5 categories with subcategories');

  // Helper to find subcategory by name
  const allSubcats = [
    ...dogSupplies.subcategories,
    ...catSupplies.subcategories,
    ...birdSupplies.subcategories,
    ...fishAquatics.subcategories,
    ...smallAnimals.subcategories,
  ];
  const sub = (name: string) => allSubcats.find((s) => s.name === name)!;

  // ── Product Tags ───────────────────────────────────────────────────
  const tags = await Promise.all(
    [
      'Organic',
      'Grain-Free',
      'Eco-Friendly',
      'Handmade',
      'Vet-Approved',
      'Puppy',
      'Kitten',
      'Senior Pet',
      'Interactive',
      'Durable',
      'Waterproof',
      'Hypoallergenic',
      'Natural',
      'Premium',
      'Budget-Friendly',
    ].map((name) => prisma.productTag.create({ data: { name } })),
  );

  console.log(`  ✓ Created ${tags.length} product tags`);

  const tag = (name: string) => tags.find((t) => t.name === name)!;

  // ── Products ───────────────────────────────────────────────────────

  // --- Pawsome Pet Foods (Sarah) ---
  const pawsomeProducts = await Promise.all([
    prisma.product.create({
      data: {
        name: 'Organic Chicken & Rice Dog Food',
        description:
          'Premium organic dog food made with free-range chicken and whole grain rice. Rich in protein and essential nutrients for adult dogs.',
        price: 39.99,
        displayPrice: 49.99,
        stock: 150,
        storeId: pawsome.id,
        subcategoryId: sub('Dog Food').id,
        tags: {
          connect: [
            { id: tag('Organic').id },
            { id: tag('Grain-Free').id },
            { id: tag('Vet-Approved').id },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Puppy Growth Formula',
        description:
          'Specially formulated for puppies up to 12 months. Contains DHA for brain development and calcium for strong bones.',
        price: 34.99,
        displayPrice: 44.99,
        stock: 200,
        storeId: pawsome.id,
        subcategoryId: sub('Dog Food').id,
        tags: {
          connect: [
            { id: tag('Puppy').id },
            { id: tag('Vet-Approved').id },
            { id: tag('Premium').id },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Senior Dog Vitality Blend',
        description:
          'Gentle nutrition for senior dogs with joint-supporting glucosamine and easy-to-digest ingredients.',
        price: 42.99,
        displayPrice: 54.99,
        stock: 80,
        storeId: pawsome.id,
        subcategoryId: sub('Dog Food').id,
        tags: {
          connect: [
            { id: tag('Senior Pet').id },
            { id: tag('Vet-Approved').id },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Wild Salmon Cat Feast',
        description:
          'Grain-free cat food crafted with wild-caught salmon. Packed with omega-3 fatty acids for a shiny coat.',
        price: 29.99,
        displayPrice: 37.99,
        stock: 120,
        storeId: pawsome.id,
        subcategoryId: sub('Cat Food').id,
        tags: {
          connect: [
            { id: tag('Grain-Free').id },
            { id: tag('Natural').id },
            { id: tag('Premium').id },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Kitten Starter Pack',
        description:
          'Nutrient-dense kitten food for the first year of life. Small kibble size perfect for tiny mouths.',
        price: 24.99,
        displayPrice: 32.99,
        stock: 175,
        storeId: pawsome.id,
        subcategoryId: sub('Cat Food').id,
        tags: {
          connect: [{ id: tag('Kitten').id }, { id: tag('Vet-Approved').id }],
        },
      },
    }),
  ]);

  // --- Whiskers & Wags (James) ---
  const whiskersProducts = await Promise.all([
    prisma.product.create({
      data: {
        name: 'Leather Adjustable Dog Collar',
        description:
          'Handcrafted genuine leather dog collar with brushed nickel hardware. Available in sizes S to XL.',
        price: 18.99,
        displayPrice: 27.99,
        stock: 300,
        storeId: whiskersWags.id,
        subcategoryId: sub('Dog Accessories').id,
        tags: {
          connect: [
            { id: tag('Handmade').id },
            { id: tag('Premium').id },
            { id: tag('Durable').id },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Cozy Cloud Pet Bed – Large',
        description:
          'Ultra-soft memory foam pet bed with removable, machine-washable cover. Fits dogs up to 80 lbs.',
        price: 49.99,
        displayPrice: 69.99,
        stock: 60,
        storeId: whiskersWags.id,
        subcategoryId: sub('Dog Accessories').id,
        tags: {
          connect: [{ id: tag('Premium').id }, { id: tag('Eco-Friendly').id }],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Cat Window Hammock',
        description:
          'Sturdy suction-cup window perch for cats. Supports up to 30 lbs and gives your kitty the perfect sunbathing spot.',
        price: 15.99,
        displayPrice: 22.99,
        stock: 200,
        storeId: whiskersWags.id,
        subcategoryId: sub('Cat Accessories').id,
        tags: {
          connect: [
            { id: tag('Durable').id },
            { id: tag('Budget-Friendly').id },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Reflective Safety Harness',
        description:
          'No-pull dog harness with reflective stitching for nighttime walks. Padded chest plate for comfort.',
        price: 22.99,
        displayPrice: 34.99,
        stock: 150,
        storeId: whiskersWags.id,
        subcategoryId: sub('Dog Accessories').id,
        tags: {
          connect: [{ id: tag('Waterproof').id }, { id: tag('Durable').id }],
        },
      },
    }),
  ]);

  // --- Aqua World (James) ---
  const aquaProducts = await Promise.all([
    prisma.product.create({
      data: {
        name: 'Tropical Fish Flake Mix',
        description:
          'Color-enhancing flake food for tropical freshwater fish. Fortified with vitamins and minerals.',
        price: 8.99,
        displayPrice: 12.99,
        stock: 500,
        storeId: aquaWorld.id,
        subcategoryId: sub('Fish Food').id,
        tags: {
          connect: [{ id: tag('Premium').id }, { id: tag('Natural').id }],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: '20-Gallon Starter Aquarium Kit',
        description:
          'Complete aquarium setup with LED lighting, filtration system, heater, and thermometer. Perfect for beginners.',
        price: 89.99,
        displayPrice: 119.99,
        stock: 25,
        storeId: aquaWorld.id,
        subcategoryId: sub('Aquariums & Tanks').id,
        tags: { connect: [{ id: tag('Budget-Friendly').id }] },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Coral Reef Decoration Set',
        description:
          "Realistic artificial coral reef ornaments. Safe, non-toxic materials that won't alter water chemistry.",
        price: 19.99,
        displayPrice: 29.99,
        stock: 100,
        storeId: aquaWorld.id,
        subcategoryId: sub('Aquarium Decorations').id,
        tags: { connect: [{ id: tag('Eco-Friendly').id }] },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Water Conditioner & Dechlorinator',
        description:
          'Instantly neutralizes chlorine, chloramines, and heavy metals. Safe for all freshwater and saltwater tanks.',
        price: 11.99,
        displayPrice: 15.99,
        stock: 350,
        storeId: aquaWorld.id,
        subcategoryId: sub('Water Care').id,
        tags: { connect: [{ id: tag('Vet-Approved').id }] },
      },
    }),
  ]);

  // --- Feathered Friends (Emily) ---
  const birdProducts = await Promise.all([
    prisma.product.create({
      data: {
        name: 'Tropical Seed & Fruit Blend',
        description:
          'Premium seed mix with dried mango, papaya, and sunflower seeds. Ideal for parrots and cockatiels.',
        price: 14.99,
        displayPrice: 19.99,
        stock: 250,
        storeId: featheredFriends.id,
        subcategoryId: sub('Bird Food').id,
        tags: {
          connect: [{ id: tag('Organic').id }, { id: tag('Natural').id }],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Canary Song Seed Mix',
        description:
          'Specially formulated blend to support vocal health in canaries and finches.',
        price: 9.99,
        displayPrice: 13.99,
        stock: 400,
        storeId: featheredFriends.id,
        subcategoryId: sub('Bird Food').id,
        tags: {
          connect: [
            { id: tag('Natural').id },
            { id: tag('Budget-Friendly').id },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Spacious Flight Cage',
        description:
          'Large wrought-iron flight cage (32"×21"×62") with multiple perches, feeding cups, and a play top.',
        price: 129.99,
        displayPrice: 179.99,
        stock: 15,
        storeId: featheredFriends.id,
        subcategoryId: sub('Cages & Aviaries').id,
        tags: {
          connect: [{ id: tag('Premium').id }, { id: tag('Durable').id }],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Foraging Puzzle Toy',
        description:
          'Interactive foraging toy that challenges birds mentally. Hides treats inside sliding compartments.',
        price: 12.99,
        displayPrice: 17.99,
        stock: 180,
        storeId: featheredFriends.id,
        subcategoryId: sub('Bird Toys').id,
        tags: {
          connect: [
            { id: tag('Interactive').id },
            { id: tag('Eco-Friendly').id },
          ],
        },
      },
    }),
  ]);

  // --- Happy Tails Toys (Marcus) ---
  const toyProducts = await Promise.all([
    prisma.product.create({
      data: {
        name: 'Indestructible Rubber Ball',
        description:
          'Ultra-tough rubber ball for aggressive chewers. Bounces unpredictably for extra fun. Non-toxic materials.',
        price: 9.99,
        displayPrice: 14.99,
        stock: 500,
        storeId: happyTails.id,
        subcategoryId: sub('Dog Toys').id,
        tags: {
          connect: [
            { id: tag('Durable').id },
            { id: tag('Budget-Friendly').id },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Tug-of-War Rope Toy',
        description:
          'Heavy-duty braided cotton rope for interactive play. Also helps clean teeth during chewing.',
        price: 7.99,
        displayPrice: 11.99,
        stock: 350,
        storeId: happyTails.id,
        subcategoryId: sub('Dog Toys').id,
        tags: {
          connect: [
            { id: tag('Durable').id },
            { id: tag('Interactive').id },
            { id: tag('Eco-Friendly').id },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Interactive Treat Puzzle',
        description:
          'Keep your dog mentally stimulated with this 3-level treat-dispensing puzzle. Adjustable difficulty.',
        price: 19.99,
        displayPrice: 28.99,
        stock: 120,
        storeId: happyTails.id,
        subcategoryId: sub('Dog Toys').id,
        tags: {
          connect: [{ id: tag('Interactive').id }, { id: tag('Premium').id }],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Feather Wand Cat Toy',
        description:
          "Retractable feather wand with interchangeable attachments. Triggers your cat's natural hunting instincts.",
        price: 6.99,
        displayPrice: 9.99,
        stock: 400,
        storeId: happyTails.id,
        subcategoryId: sub('Cat Toys').id,
        tags: {
          connect: [
            { id: tag('Interactive').id },
            { id: tag('Budget-Friendly').id },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Catnip Mouse Set (5-pack)',
        description:
          'Five adorable plush mice filled with premium organic catnip. Machine washable for long-lasting fun.',
        price: 8.99,
        displayPrice: 12.99,
        stock: 250,
        storeId: happyTails.id,
        subcategoryId: sub('Cat Toys').id,
        tags: {
          connect: [
            { id: tag('Organic').id },
            { id: tag('Budget-Friendly').id },
          ],
        },
      },
    }),
  ]);

  // --- Pocket Pets Paradise (Marcus) – store is PENDING, no products yet ---

  // --- The Grooming Den (Olivia) ---
  const groomProducts = await Promise.all([
    prisma.product.create({
      data: {
        name: 'Oatmeal & Aloe Dog Shampoo',
        description:
          'Soothing shampoo for dogs with sensitive skin. Natural oatmeal and aloe vera formula, soap-free.',
        price: 11.99,
        displayPrice: 16.99,
        stock: 300,
        storeId: groomingDen.id,
        subcategoryId: sub('Dog Grooming').id,
        tags: {
          connect: [
            { id: tag('Natural').id },
            { id: tag('Hypoallergenic').id },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Professional Deshedding Tool',
        description:
          'Stainless steel deshedding brush that reduces shedding by up to 90%. Works on dogs and cats.',
        price: 24.99,
        displayPrice: 34.99,
        stock: 180,
        storeId: groomingDen.id,
        subcategoryId: sub('Dog Grooming').id,
        tags: {
          connect: [{ id: tag('Premium').id }, { id: tag('Durable').id }],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Cat Grooming Glove',
        description:
          'Gentle silicone grooming glove that removes loose fur while petting your cat. Machine washable.',
        price: 8.99,
        displayPrice: 13.99,
        stock: 220,
        storeId: groomingDen.id,
        subcategoryId: sub('Cat Grooming').id,
        tags: {
          connect: [
            { id: tag('Eco-Friendly').id },
            { id: tag('Budget-Friendly').id },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Pet Nail Clipper Kit',
        description:
          'Professional-grade nail clipper with safety guard, nail file, and styptic powder. For dogs and cats.',
        price: 14.99,
        displayPrice: 21.99,
        stock: 160,
        storeId: groomingDen.id,
        subcategoryId: sub('Dog Grooming').id,
        tags: {
          connect: [{ id: tag('Vet-Approved').id }, { id: tag('Premium').id }],
        },
      },
    }),
    prisma.product.create({
      data: {
        name: 'Lavender Calming Spray',
        description:
          'All-natural calming spray with lavender and chamomile. Reduces anxiety during grooming sessions.',
        price: 9.99,
        displayPrice: 14.99,
        stock: 275,
        storeId: groomingDen.id,
        subcategoryId: sub('Dog Health').id,
        tags: {
          connect: [
            { id: tag('Natural').id },
            { id: tag('Hypoallergenic').id },
            { id: tag('Vet-Approved').id },
          ],
        },
      },
    }),
  ]);

  const allProducts = [
    ...pawsomeProducts,
    ...whiskersProducts,
    ...aquaProducts,
    ...birdProducts,
    ...toyProducts,
    ...groomProducts,
  ];

  console.log(`  ✓ Created ${allProducts.length} products`);

  // ── Orders ─────────────────────────────────────────────────────────
  // A few sample orders from the admin acting as a customer

  await prisma.order.create({
    data: {
      userId: adminId,
      storeId: pawsome.id,
      status: 'DELIVERED',
      city: 'Portland',
      state: 'Oregon',
      country: 'United States',
      zipCode: '97201',
      streetAddress: '123 NW Couch St',
      notes: 'Leave at front door',
      totalAmount: 94.98,
      orderItems: {
        create: [
          {
            productId: pawsomeProducts[0].id, // Organic Chicken Dog Food
            quantity: 1,
            unitPrice: 49.99,
            subtotal: 49.99,
          },
          {
            productId: pawsomeProducts[3].id, // Wild Salmon Cat Feast
            quantity: 1,
            unitPrice: 37.99,
            subtotal: 37.99,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      userId: adminId,
      storeId: happyTails.id,
      status: 'SHIPPED',
      city: 'Seattle',
      state: 'Washington',
      country: 'United States',
      zipCode: '98101',
      streetAddress: '456 Pike St',
      totalAmount: 38.97,
      orderItems: {
        create: [
          {
            productId: toyProducts[0].id, // Rubber Ball
            quantity: 2,
            unitPrice: 14.99,
            subtotal: 29.98,
          },
          {
            productId: toyProducts[3].id, // Feather Wand
            quantity: 1,
            unitPrice: 9.99,
            subtotal: 9.99,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      userId: adminId,
      storeId: groomingDen.id,
      status: 'PENDING',
      city: 'Denver',
      state: 'Colorado',
      country: 'United States',
      zipCode: '80202',
      streetAddress: '789 Larimer St',
      notes: 'Apartment 4B, buzz #402',
      totalAmount: 51.98,
      orderItems: {
        create: [
          {
            productId: groomProducts[0].id, // Oatmeal Shampoo
            quantity: 1,
            unitPrice: 16.99,
            subtotal: 16.99,
          },
          {
            productId: groomProducts[1].id, // Deshedding Tool
            quantity: 1,
            unitPrice: 34.99,
            subtotal: 34.99,
          },
        ],
      },
    },
  });

  console.log('  ✓ Created 3 orders with items');

  // ── Featured Products & Stores ─────────────────────────────────────
  await Promise.all([
    prisma.featuredProduct.create({
      data: { productId: pawsomeProducts[0].id, position: 1 },
    }),
    prisma.featuredProduct.create({
      data: { productId: whiskersProducts[1].id, position: 2 },
    }),
    prisma.featuredProduct.create({
      data: { productId: toyProducts[2].id, position: 3 },
    }),
    prisma.featuredProduct.create({
      data: { productId: groomProducts[1].id, position: 4 },
    }),
    prisma.featuredStore.create({ data: { storeId: pawsome.id, position: 1 } }),
    prisma.featuredStore.create({
      data: { storeId: happyTails.id, position: 2 },
    }),
    prisma.featuredStore.create({
      data: { storeId: groomingDen.id, position: 3 },
    }),
  ]);

  console.log('  ✓ Created featured products and stores');

  console.log('\n✅ Seed completed successfully!');
  console.log('\n📋 Login credentials (all use password "Password123"):');
  console.log('   Admin:  admin@cheebo.app');
  console.log('   Seller: sarah@example.com');
  console.log('   Seller: james@example.com');
  console.log('   Seller: emily@example.com');
  console.log('   Seller: marcus@example.com');
  console.log('   Seller: olivia@example.com');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
