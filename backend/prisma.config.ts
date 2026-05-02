import 'dotenv/config';
import { defineConfig } from 'prisma/config';
import { buildDatabaseUrl } from './src/common/database-url';

export default defineConfig({
  schema: 'prisma/schema',
  migrations: {
    path: 'prisma/migrations',
    seed: 'npx tsx prisma/seed.ts',
  },
  datasource: {
    // migrate deploy uses the native engine which requires mysql:// not mariadb://
    url: buildDatabaseUrl().replace('mariadb://', 'mysql://'),
  },
});
