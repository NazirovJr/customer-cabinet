import { PrismaPg } from '@prisma/adapter-pg';

// Малый пул: в serverless каждый инстанс держит свои соединения, Neon отдаёт их через pooler
export function createAdapter(connectionString: string): PrismaPg {
  return new PrismaPg({ connectionString, max: 5, connectionTimeoutMillis: 5_000, idleTimeoutMillis: 5_000 });
}
