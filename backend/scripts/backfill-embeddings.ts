/**
 * One-time backfill: (re)generate embeddings for approved products that have
 * none yet by firing the n8n embedding webhook for each, throttled to stay
 * within the Gemini free-tier rate limit. Idempotent — only products with a
 * NULL embedding are selected, so re-running skips ones already done.
 *
 * Usage:
 *   npx tsx scripts/backfill-embeddings.ts             # fire the webhooks
 *   npx tsx scripts/backfill-embeddings.ts --dry-run   # count only, no calls
 *
 * Env: N8N_EMBED_WEBHOOK_URL (required unless --dry-run), N8N_WEBHOOK_SECRET,
 *      EMBED_BACKFILL_DELAY_MS (default 1500), DATABASE_URL (via Prisma).
 */
import 'dotenv/config';
import { PrismaClient, Prisma } from '../src/generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { buildDatabaseUrl } from '../src/common/database-url';

const DEFAULT_DELAY_MS = 1500;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const webhookUrl = process.env.N8N_EMBED_WEBHOOK_URL;
  const secret = process.env.N8N_WEBHOOK_SECRET ?? '';
  const delayMs =
    Number(process.env.EMBED_BACKFILL_DELAY_MS) || DEFAULT_DELAY_MS;

  if (!dryRun && !webhookUrl) {
    throw new Error('N8N_EMBED_WEBHOOK_URL is required (or pass --dry-run)');
  }

  const adapter = new PrismaMariaDb(buildDatabaseUrl());
  const prisma = new PrismaClient({ adapter });

  try {
    const products = await prisma.product.findMany({
      where: {
        isBanned: false,
        verificationStatus: 'APPROVED',
        embedding: { equals: Prisma.DbNull },
      },
      select: {
        id: true,
        name: true,
        description: true,
        subcategory: { select: { name: true } },
        tags: { select: { name: true } },
      },
      orderBy: { id: 'asc' },
    });

    console.log(
      `Found ${products.length} approved product(s) without an embedding.`,
    );
    if (dryRun) {
      console.log('Dry run — no webhooks fired.');
      return;
    }

    let queued = 0;
    let failed = 0;
    for (const p of products) {
      try {
        const res = await fetch(webhookUrl as string, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-api-key': secret },
          body: JSON.stringify({
            id: p.id,
            name: p.name,
            description: p.description,
            categoryName: p.subcategory?.name ?? '',
            tags: p.tags.map((t) => t.name),
          }),
        });
        res.ok ? queued++ : failed++;
        console.log(`#${p.id} ${p.name} -> ${res.status}`);
      } catch (err) {
        failed++;
        console.error(`#${p.id} failed:`, err);
      }
      await sleep(delayMs);
    }

    console.log(`Done. Queued ${queued}, failed ${failed}.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
