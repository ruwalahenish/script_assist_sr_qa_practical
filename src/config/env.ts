import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

/**
 * Single place where process.env is read and validated.
 * Fails fast with a readable message instead of a cryptic "undefined" deep inside a test.
 */
const envSchema = z.object({
  SAUCEDEMO_BASE_URL: z.url(),
  SAUCEDEMO_PASSWORD: z.string().min(1),
  BOOKER_BASE_URL: z.url(),
  BOOKER_USERNAME: z.string().min(1),
  BOOKER_PASSWORD: z.string().min(1),
  TODOMVC_BASE_URL: z.url(),
  APP: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  throw new Error(
    `Invalid environment configuration:\n${issues}\nCopy .env.example to .env and fill it in.`,
  );
}

export const env = parsed.data;
