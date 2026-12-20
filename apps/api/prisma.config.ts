import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Пустая строка, чтобы `prisma generate` работал без БД (CI, сборка без .env)
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  datasource: { url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? '' },
});
