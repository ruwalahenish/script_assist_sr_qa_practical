import type { APIResponse } from '@playwright/test';
import type { z } from 'zod';

/**
 * Reads a JSON response and validates it against a zod schema.
 * On mismatch the error lists every offending field plus the status, which is far easier to
 * debug than a failed `toEqual` on a large object.
 */
export async function parseBody<S extends z.ZodType>(
  response: APIResponse,
  schema: S,
): Promise<z.infer<S>> {
  const body: unknown = await response.json();
  const result = schema.safeParse(body);
  if (!result.success) {
    const issues = result.error.issues.map(
      (i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`,
    );
    throw new Error(
      `Schema mismatch for ${response.url()} (${response.status()}):\n${issues.join('\n')}`,
    );
  }
  return result.data;
}
