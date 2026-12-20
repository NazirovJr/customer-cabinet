import { z } from 'zod';

export const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  DEMO_MODE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  WEB_ORIGIN: z
    .string()
    .min(1)
    .default('http://localhost:5173')
    .transform((v) => v.replace(/\/+$/, '')),
  // каталог с PDF счетов; по умолчанию assets/invoices рядом со сборкой
  INVOICE_ASSETS_DIR: z.string().min(1).optional(),
  PORT: z.coerce.number().int().positive().default(3000),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  return envSchema.parse(raw);
}
